import type { Metadata } from 'next';
import { requireUser } from '@/lib/auth';
import { VIDEOS } from '@/lib/study/videos';

export const metadata: Metadata = { title: 'Lecture videos' };

export default async function VideosPage() {
  await requireUser();
  const courses = Array.from(new Set(VIDEOS.map((v) => v.course)));

  return (
    <section className="card" style={{ maxWidth: 900 }} aria-labelledby="vid-title">
      <h1 id="vid-title">Lecture videos</h1>
      <p className="lede">One short whiteboard video per lecture, with the points past exams asked about and memory tricks.</p>
      {courses.map((course) => (
        <div key={course} style={{ marginBottom: '1.5rem' }}>
          <h2>{course}</h2>
          {VIDEOS.filter((v) => v.course === course).map((v) => (
            <details key={v.slug} style={{ marginBottom: '0.75rem' }}>
              <summary style={{ cursor: 'pointer', fontWeight: 600 }}>
                {v.title} <span className="hint">· {v.minutes} min</span>
              </summary>
              <video controls preload="none" playsInline style={{ width: '100%', marginTop: '0.5rem', borderRadius: 8, background: '#000' }} src={`/videos/${v.slug}.mp4`} />
            </details>
          ))}
        </div>
      ))}
    </section>
  );
}
