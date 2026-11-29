import { router } from 'expo-router';

import { AddIdeaForm } from '@/components/add-idea-form';

/** The floating Add button's screen. A modal route, so Android Back cancels it. */
export default function AddScreen() {
  return <AddIdeaForm onDone={() => router.back()} />;
}
