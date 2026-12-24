import wave,subprocess,numpy as np
# music + sound effects
R=44100; N=int(R*8.124); mus=np.zeros(N); fx=np.zeros(N); rng=np.random.default_rng(1)
def add(buf,t,x,g):
    i=int(t*R); x=x[:max(0,N-i)]; buf[i:i+len(x)]+=x*g
def tone(f,d,decay):
    t=np.arange(int(d*R))/R; return (np.sin(2*np.pi*f*t)+0.3*np.sin(4*np.pi*f*t))*np.exp(-t*decay)*np.minimum(1,t*200)
beat=0.3
for k in range(int(8.1/beat)):
    t=k*beat
    scale=[523,659,784,880,784,659,587,659] if t<2.8 else [440,523,659,523,415,523,659,523] if t<4.75 else [587,740,880,988,880,740,659,740]
    add(mus,t,tone(scale[k%8],0.45,9),0.5)
    if k%2==0: add(mus,t,tone(scale[0]/4,0.55,5),0.8)
def whoosh(d=0.35):
    n=int(d*R); x=rng.standard_normal(n); x=np.convolve(x,np.ones(24)/24,'same'); return x*np.sin(np.linspace(0,np.pi,n))**2*3
for c in (1.40,2.80,4.75,6.35): add(fx,c-0.17,whoosh(),0.35)
for t in (3.00,3.25,3.55): add(fx,t,tone(900,0.12,30)+tone(1350,0.12,35),0.3)
add(fx,5.25,tone(1046,0.6,6),0.35); add(fx,5.33,tone(1568,0.6,6),0.3)
add(fx,6.4,whoosh(1.7),0.45)
# chatter murmur in the busy market
mur=np.convolve(rng.standard_normal(int(2.8*R)),np.ones(40)/40,'same'); mur*=1+np.sin(np.arange(len(mur))/R*23)*0.5; add(fx,0,mur,0.12)
mus/=np.abs(mus).max(); mus*=0.30
x=np.clip(mus+fx*0.4,-1,1)
with wave.open('bed.wav','wb') as f:
    f.setnchannels(1); f.setsampwidth(2); f.setframerate(R); f.writeframes((x*32767).astype(np.int16).tobytes())
subprocess.run('ffmpeg -y -v error -i public/voice.mp3 -i bed.wav -filter_complex "[0:a][1:a]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.95" public/mix.wav',shell=True,check=True)
