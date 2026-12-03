import { AppEditor } from '@/components/app-editor';
import { EditorProvider } from '@/providers/resources';
import { loadEditor } from '@/server/actions';

export default async function EditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <EditorProvider key={id} load={loadEditor.bind(null, id)}>
      <AppEditor id={id} />
    </EditorProvider>
  );
}
