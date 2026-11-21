import { redirect } from 'next/navigation';

// Videos now live as a tab on the study page.
export default function VideosPage() {
  redirect('/study#videos');
}
