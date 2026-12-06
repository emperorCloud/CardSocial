import { requireAdmin } from '@/lib/auth';
import { json, safe } from '@/lib/http';
import { deleteProvider, listProviderRows, toProviderInfo } from '@/lib/providers';

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return safe(async () => {
    await requireAdmin(req);
    const { id } = await params;
    await deleteProvider(id);
    return json({ providers: (await listProviderRows()).map(toProviderInfo) });
  });
}
