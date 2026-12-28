import { redirect } from 'next/navigation';

export default function LegacyForumRedirectPage() {
  redirect('/features/farmer-forum');
}
