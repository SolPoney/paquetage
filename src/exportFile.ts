import { Capacitor } from '@capacitor/core';

/**
 * Exporte un fichier texte.
 * - Navigateur : téléchargement classique.
 * - APK : la WebView Android ne gère pas les téléchargements de blobs ; on écrit le
 *   fichier dans le cache privé de l'app puis on ouvre la feuille de partage Android
 *   (Drive, Fichiers, mail, autre téléphone…). Aucune permission de stockage requise.
 */
export async function exportTextFile(filename: string, content: string): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    const [{ Filesystem, Directory, Encoding }, { Share }] = await Promise.all([
      import('@capacitor/filesystem'),
      import('@capacitor/share'),
    ]);
    const { uri } = await Filesystem.writeFile({
      path: filename,
      data: content,
      directory: Directory.Cache,
      encoding: Encoding.UTF8,
    });
    await Share.share({ title: 'Sauvegarde Paquetage', files: [uri] });
    return;
  }
  const url = URL.createObjectURL(new Blob([content], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
