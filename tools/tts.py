"""يولّد التعليق الصوتي لحلقات «من السيرة والسلف» من نصوص narration/scripts/*.json
كل مقطع يُحفظ ملفاً مستقلاً: narration/audio/<الحلقة>/<الصوت>/<رقم>.mp3 (أحادي 48 ك.ب/ث)."""
import asyncio, json, os, glob, subprocess
import edge_tts

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEFAULT_VOICES = ['ar-SA-HamedNeural']

async def one(text, voice, out, rate, pitch):
    tmp = out + '.tmp.mp3'
    if voice.startswith('eleven:'):
        import urllib.request
        vid = voice.split(':', 1)[1]
        body = json.dumps({'text': text, 'model_id': 'eleven_multilingual_v2',
                           'voice_settings': {'stability': 0.55, 'similarity_boost': 0.75, 'style': 0.1, 'use_speaker_boost': True}}).encode()
        req = urllib.request.Request('https://api.elevenlabs.io/v1/text-to-speech/' + vid + '?output_format=mp3_44100_128', data=body,
                                     headers={'xi-api-key': os.environ['ELEVENLABS_API_KEY'], 'Content-Type': 'application/json', 'Accept': 'audio/mpeg'})
        with urllib.request.urlopen(req, timeout=120) as r:
            open(tmp, 'wb').write(r.read())
    elif voice == 'google-ar':
        from gtts import gTTS
        gTTS(text, lang='ar', tld='com').save(tmp)
    else:
        c = edge_tts.Communicate(text, voice, rate=rate, pitch=pitch)
        await c.save(tmp)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', tmp, '-ac', '1', '-b:a', '48k', '-af', 'apad=pad_dur=0.35', out], check=True)
    os.remove(tmp)

def list_eleven():
    key = os.environ.get('ELEVENLABS_API_KEY')
    if not key: return
    import urllib.request
    try:
        req = urllib.request.Request('https://api.elevenlabs.io/v1/voices', headers={'xi-api-key': key})
        data = json.loads(urllib.request.urlopen(req, timeout=60).read())
        for v in data.get('voices', []):
            print('VOICE', v['voice_id'], v.get('name'), (v.get('labels') or {}).get('gender'), (v.get('labels') or {}).get('accent'))
    except Exception as e:
        print('VOICES ERR', e)

async def main():
    list_eleven()
    for path in sorted(glob.glob(os.path.join(ROOT, 'narration/scripts/*.json'))):
        ep = json.load(open(path, encoding='utf-8'))
        name = os.path.splitext(os.path.basename(path))[0]
        voices = ep.get('voices') or DEFAULT_VOICES
        rate, pitch = ep.get('rate', '-6%'), ep.get('pitch', '-2Hz')
        for v in voices:
            if v.startswith('eleven:') and not os.environ.get('ELEVENLABS_API_KEY'):
                print('no ElevenLabs key, skip', v); continue
            d = os.path.join(ROOT, 'narration/audio', name, v.replace(':', '_'))
            os.makedirs(d, exist_ok=True)
            for i, seg in enumerate(ep['segments']):
                txt = seg.get('say') or seg.get('text')
                if not txt or seg.get('quran'):
                    continue
                out = os.path.join(d, '%02d.mp3' % i)
                stamp = out + '.txt'
                if os.path.exists(out) and os.path.exists(stamp) and open(stamp, encoding='utf-8').read() == txt + rate + pitch:
                    continue
                ok = False
                for attempt in range(10):
                    try:
                        await one(txt, v, out, rate, pitch); ok = True; break
                    except Exception as e:
                        print('retry', name, v, i, str(e)[:80]); await asyncio.sleep(2 + attempt * 2)
                tmp = out + '.tmp.mp3'
                if os.path.exists(tmp): os.remove(tmp)
                if ok:
                    open(stamp, 'w', encoding='utf-8').write(txt + rate + pitch)
                    print('ok', name, v, i)
                else:
                    print('FAILED', name, v, i)

asyncio.run(main())
