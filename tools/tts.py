"""يولّد التعليق الصوتي لحلقات «من السيرة والسلف» من نصوص narration/scripts/*.json
كل مقطع يُحفظ ملفاً مستقلاً: narration/audio/<الحلقة>/<الصوت>/<رقم>.mp3 (أحادي 48 ك.ب/ث)."""
import asyncio, json, os, glob, subprocess
import edge_tts

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEFAULT_VOICES = ['ar-SA-HamedNeural']

async def one(text, voice, out, rate, pitch):
    tmp = out + '.tmp.mp3'
    if voice == 'google-ar':
        from gtts import gTTS
        gTTS(text, lang='ar', tld='com').save(tmp)
    else:
        c = edge_tts.Communicate(text, voice, rate=rate, pitch=pitch)
        await c.save(tmp)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', tmp, '-ac', '1', '-b:a', '48k', '-af', 'apad=pad_dur=0.35', out], check=True)
    os.remove(tmp)

async def main():
    for path in sorted(glob.glob(os.path.join(ROOT, 'narration/scripts/*.json'))):
        ep = json.load(open(path, encoding='utf-8'))
        name = os.path.splitext(os.path.basename(path))[0]
        voices = ep.get('voices') or DEFAULT_VOICES
        rate, pitch = ep.get('rate', '-6%'), ep.get('pitch', '-2Hz')
        for v in voices:
            d = os.path.join(ROOT, 'narration/audio', name, v)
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
