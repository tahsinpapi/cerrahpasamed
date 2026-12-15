// Legal notice shown at the bottom of every page. Keep it in step with the copy in private/study.html.
import { EDITION_NAME, getEdition } from '@/lib/edition';

export default async function SiteFooter() {
  const edition = await getEdition();
  return (
    <footer className="site-footer">
      <p>
        <strong>Unofficial student project.</strong> This site is made by students for students. It is not an
        official website of, and is not endorsed by, İstanbul University-Cerrahpaşa or any of its faculties.
      </p>
      <p>
        <strong>For study only, not medical advice.</strong> Notes, questions, answers and videos are summaries
        prepared by students and may contain mistakes. Always check against your lecture material and textbooks.
      </p>
      <p>
        <strong>Copyright.</strong> Lecture slides, figures and other third-party material remain the property of
        their authors and are shown only for the private, non-commercial study of course members. If you are a rights
        holder and want something removed, contact the site administrator and it will be taken down promptly.
      </p>
      <p>
        <strong>Privacy.</strong> We store your email, nickname and study progress only to run this site. They are
        not sold or shared, and you can ask for your account to be deleted at any time.
      </p>
      <p lang="tr" className="site-footer-tr">
        Bu site öğrenciler tarafından hazırlanmış resmi olmayan bir çalışma sitesidir; İstanbul Üniversitesi-Cerrahpaşa
        ile resmi bir bağı yoktur. İçerikler yalnızca ders çalışma amaçlıdır, hata içerebilir ve tıbbi tavsiye değildir.
      </p>
      <p className="site-footer-small">© 2026 {EDITION_NAME[edition]} by Tahsin</p>
    </footer>
  );
}
