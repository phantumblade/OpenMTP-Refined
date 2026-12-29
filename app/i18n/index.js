import { APP_LANGUAGE_TYPE, DEVICE_TYPE } from '../enums';

const italian = {
  'Sort by': 'Ordina per',
  'Selection: {items}. {size}': 'Selezione: {items}. {size}',
  'Size unavailable': 'Dimensione non disponibile',
  'At least {size}': 'Almeno {size}',
  'Folder contents and unknown sizes are excluded.':
    'Sono esclusi il contenuto delle cartelle e i file di dimensione sconosciuta.',
  '{field}, {direction}. Click to reverse':
    '{field}, {direction}. Clic per invertire',
  ascending: 'crescente',
  descending: 'decrescente',
  Actions: 'Azioni',
  'No favorites yet': 'Ancora nessun preferito',
  'Fewer connection hiccups': 'Meno intoppi nella connessione',
  'When the macOS Photos service holds on to your phone, OpenMTP releases it for you.':
    'Se il servizio Foto di macOS tiene occupato il telefono, OpenMTP lo libera al posto tuo.',
  'Clear help when something goes wrong': 'Aiuto chiaro quando qualcosa non va',
  'If the connection fails, OpenMTP tells you why and what to do next.':
    'Se la connessione non riesce, OpenMTP ti dice perché e cosa fare.',
  'Keep up to 5 folders one click away in the side menu.':
    'Tieni fino a 5 cartelle a portata di clic nel menu laterale.',
  'Filters by date and type': 'Filtri per data e tipo',
  "Find yesterday's photos or only the videos, with dates in your language's format.":
    'Trova le foto di ieri o solo i video, con le date nel formato italiano.',
  'Transfers you can follow': 'Trasferimenti sotto controllo',
  'See each step, the speed and the file being copied, on a smooth progress bar.':
    'Vedi ogni fase, la velocità e il file in copia, con una barra che avanza fluida.',
  'You decide which folders OpenMTP opens':
    'Decidi tu quali cartelle apre OpenMTP',
  'Before macOS asks for Desktop, Documents or Downloads, OpenMTP explains why. Change it anytime in Settings.':
    'Prima che macOS chieda l’accesso a Scrivania, Documenti o Download, OpenMTP ti spiega perché. Puoi cambiare idea quando vuoi nelle Impostazioni.',
  'Material 3 Expressive design': 'Design Material 3 Expressive',
  "Google's colors, shapes and motion, in light and dark themes.":
    'Colori, forme e animazioni di Google, con tema chiaro e scuro.',
  'In your language': 'Nella tua lingua',
  "OpenMTP starts in your Mac's language. You can change it, and the font, in Settings.":
    'OpenMTP parte nella lingua del tuo Mac. Puoi cambiarla, insieme al carattere, nelle Impostazioni.',
  "Here's what's new in version {version}.":
    'Ecco le novità della versione {version}.',
  Documents: 'Documenti',
  'Let OpenMTP open “{name}”?': 'Vuoi che OpenMTP apra “{name}”?',
  'macOS protects this folder. When you continue, macOS asks whether OpenMTP can open it: choose Allow.':
    'macOS protegge questa cartella. Quando continui, macOS ti chiede se OpenMTP può aprirla: scegli Consenti.',
  '“{name}” is closed to OpenMTP': '“{name}” è chiusa per OpenMTP',
  'You chose not to let OpenMTP open this folder. You can allow it now, or later in Settings → Privacy.':
    'Hai scelto di non far aprire questa cartella a OpenMTP. Puoi consentirlo ora o in seguito da Impostazioni → Privacy.',
  'macOS blocked “{name}”': 'macOS ha bloccato “{name}”',
  'Open System Settings → Privacy & Security → Files and Folders, turn on this folder for OpenMTP, then try again.':
    'Apri Impostazioni di Sistema → Privacy e sicurezza → File e cartelle, attiva questa cartella per OpenMTP e riprova.',
  'OpenMTP reads it only when you open it, to show and copy your files.':
    'OpenMTP la legge solo quando la apri, per mostrare e copiare i tuoi file.',
  'Nothing leaves your Mac except the files you copy to your phone.':
    'Dal Mac non esce nulla, tranne i file che copi sul telefono.',
  "Don't allow": 'Non consentire',
  'Not now': 'Non ora',
  'System Settings': 'Impostazioni di Sistema',
  Allow: 'Consenti',
  Continue: 'Continua',
  'External and removable disks': 'Dischi esterni e rimovibili',
  'Folder access': 'Accesso alle cartelle',
  'macOS protects some folders and asks before an app opens them. Choose which ones OpenMTP can use: it asks only when you open them.':
    'macOS protegge alcune cartelle e chiede il permesso prima che un’app le apra. Scegli quali può usare OpenMTP: le chiede solo quando le apri.',
  'OpenMTP explains and asks you first': 'OpenMTP ti spiega e chiede prima',
  Allowed: 'Consentito',
  'Blocked by macOS': 'Bloccato da macOS',
  'Not used by OpenMTP': 'Non usata da OpenMTP',
  "Don't use": 'Non usare',
  'Allowed by Full Disk Access': 'Consentito dall’accesso completo al disco',
  'Full Disk Access': 'Accesso completo al disco',
  'On: OpenMTP can open every folder without asking.':
    'Attivo: OpenMTP può aprire ogni cartella senza chiedere.',
  'Optional, not needed. Lets OpenMTP open every folder without asking.':
    'Facoltativo, non necessario. Permette a OpenMTP di aprire ogni cartella senza chiedere.',
  '{count} results in “{folder}” and subfolders':
    '{count} risultati in “{folder}” e sottocartelle',
  'This Mac': 'Questo Mac',
  'Local files': 'File locali',
  'Other drives': 'Altri dischi',
  'Used space': 'Spazio usato',
  '{free} free of {total}': '{free} liberi su {total}',
  '{free} free': '{free} liberi',
  'App color': 'Colore dell’app',
  'The color the whole Material 3 palette is built from.':
    'Il colore da cui nasce tutta la palette Material 3.',
  'Like macOS': 'Come macOS',
  Blue: 'Blu',
  Purple: 'Viola',
  Pink: 'Rosa',
  Red: 'Rosso',
  Orange: 'Arancione',
  Yellow: 'Giallo',
  Green: 'Verde',
  Transfers: 'Trasferimenti',
  'In progress': 'In corso',
  'Ready to paste': 'Pronti da incollare',
  'Copied from {device}. Paste them with ⌘V in the other pane.':
    'Copiati da {device}. Incollali con ⌘V nell’altro pannello.',
  Clear: 'Svuota',
  History: 'Cronologia',
  'Clear history': 'Cancella cronologia',
  'The copies you make will be listed here. To copy, select files, press ⌘C, then ⌘V in the other pane.':
    'Qui trovi l’elenco delle copie fatte. Per copiare seleziona i file, premi ⌘C e poi ⌘V nell’altro pannello.',
  'Open the destination folder': 'Apri la cartella di destinazione',
  'Show details': 'Mostra i dettagli',
  'Continue in the background': 'Continua in background',
  'Back up photos to the Mac': 'Backup delle foto sul Mac',
  'Photo backup': 'Backup foto',
  'Copies to the Mac the phone’s new photos and videos, skipping the ones already copied.':
    'Copia sul Mac le foto e i video nuovi del telefono, saltando quelli già copiati.',
  'Change folder': 'Cambia cartella',
  'Back up now': 'Avvia il backup',
  'How it works': 'Come funziona',
  'A lighter Sort by bar': 'Barra Ordina per più leggera',
  'A calmer green': 'Un verde più equilibrato',
  'A copy window that comes alive': 'Una finestra di copia che prende vita',
  'Stop a copy': 'Ferma una copia',
  'A time left you can trust': 'Un tempo rimasto affidabile',
  'The time left counts from the first byte, leaves out the moments the phone waits and goes down like a clock, one second at a time, catching up with a change of speed without jumping about.':
    'Il tempo rimasto si conta dal primo byte, non tiene conto delle attese del telefono e scende come un orologio, un secondo alla volta, seguendo un cambio di velocità senza saltare.',
  'Already there? You choose, item by item':
    'Ci sono già? Scegli tu, uno per uno',
  'When some items are already at the destination, the copy window lists them and asks what to do with each one: replace it (folders are merged), keep both (the new one gets a name like “IMG (1).jpg”) or skip it. One already the same size is suggested to skip, so a copy that stopped can be finished without copying everything again.':
    'Quando alcuni elementi sono già nella destinazione, la finestra della copia li elenca e chiede cosa fare con ciascuno: sostituirlo (le cartelle vengono unite), tenerli entrambi (il nuovo prende un nome come “IMG (1).jpg”) o saltarlo. Se uno ha già la stessa dimensione viene proposto di saltarlo, così una copia interrotta si finisce senza ricopiare tutto.',
  'Steadier copies of big videos': 'Copie più solide dei video grandi',
  'While a file is moving the app now waits up to a minute for a phone that goes quiet, instead of 15 seconds, so a short pause of the phone no longer breaks the USB connection. The arrow in the copy window points the way the files go.':
    'Mentre un file passa, l’app ora aspetta fino a un minuto un telefono che si ferma, invece di 15 secondi, così una breve pausa del telefono non interrompe più la connessione USB. La freccia nella finestra della copia punta dove vanno i file.',
  'A running copy now has Cancel: it finishes the file it is on and stops there, so nothing is left half copied. What was copied stays, and Start again picks it up.':
    'Una copia in corso ora ha Annulla: finisce il file che sta copiando e si ferma lì, così niente resta copiato a metà. Quello già copiato resta, e Ricomincia la riprende.',
  'One big Material shape tells how the copy is going: it spins with the speed, leaves little shapes behind as it advances, waits with a pause when the phone stops or a file is already there, and bursts into a check when done. It shrinks into the pill and grows back without stretching.':
    'Una grande forma Material racconta come va la copia: gira con la velocità, lascia piccole forme mentre avanza, aspetta con una pausa quando il telefono si ferma o un file c’è già, e si apre in una spunta alla fine. Si riduce nella pillola e torna grande senza deformarsi.',
  'A new typeface: Allo': 'Un nuovo carattere: Allo',
  'Allo, a warm and clear typeface made for screens, is now one of the fonts you can pick in Settings.':
    'Allo, un carattere caldo e leggibile pensato per gli schermi, ora è tra quelli che puoi scegliere nelle Impostazioni.',
  'Drag and watch them arrive': 'Trascina e guardali arrivare',
  'Dragging files shows a stack of what you move and where it goes. Drop it and the copy opens from it, while the items appear in the other pane and fill up as they arrive.':
    'Trascinando i file vedi una pila di ciò che sposti e dove va. Rilasciala e la copia si apre da lì, mentre gli elementi compaiono nell’altro pannello e si riempiono man mano che arrivano.',
  'Connected selection': 'Selezione collegata',
  'Selected items next to each other join into one shape, like the button groups of the app.':
    'Gli elementi selezionati vicini si uniscono in un’unica forma, come i gruppi di pulsanti dell’app.',
  'Phone folders open right away': 'Le cartelle del telefono si aprono subito',
  'Even folders with thousands of photos open at once and fill up while you look. Change folder whenever you like, and the ones already seen come back instantly.':
    'Anche le cartelle con migliaia di foto si aprono subito e si riempiono mentre guardi. Cambia cartella quando vuoi: quelle già viste ricompaiono all’istante.',
  'Faster copies to the phone': 'Copie verso il telefono più veloci',
  'Copies start much sooner, and keep their speed even when the phone folder is already full of files.':
    'Le copie partono molto prima e restano veloci anche quando la cartella del telefono è già piena di file.',
  'Cancel means stop': 'Annulla vuol dire stop',
  'Cancel also works while the app is still checking the destination, and always tells you how many files were copied.':
    'Annulla funziona anche mentre l’app sta ancora controllando la destinazione, e ti dice sempre quanti file sono stati copiati.',
  'Faster copies from the phone': 'Copie dal telefono più veloci',
  'Copying many photos and videos to the Mac starts right away and goes much faster, without long waits while preparing.':
    'Copiare tante foto e video sul Mac parte subito ed è molto più veloce, senza lunghe attese di preparazione.',
  'The green app color is now as balanced as the blue one, in both the light and the dark theme.':
    'Il colore verde dell’app ora è equilibrato come il blu, sia nel tema chiaro sia in quello scuro.',
  'Permissions that stay': 'Permessi che restano',
  'The folders and disks you allow stay allowed after an update: macOS no longer asks again each time.':
    'Le cartelle e i dischi che consenti restano consentiti dopo un aggiornamento: macOS non li richiede più ogni volta.',
  'The Sort by bar floats over the files on a soft blur, like the bar at the bottom of each pane.':
    'La barra Ordina per galleggia sopra i file con una sfocatura leggera, come la barra in fondo a ogni pannello.',
  'Every drive in the side menu': 'Tutti i dischi nel menu laterale',
  'Updates in the OpenMTP menu': 'Aggiornamenti nel menu di OpenMTP',
  'When a new version is ready, the OpenMTP menu in the menu bar says so and installs it with one click.':
    'Quando una nuova versione è pronta, il menu OpenMTP nella barra dei menu lo dice e la installa con un clic.',
  'The side menu lists the Mac’s own disk and every drive plugged in, with the free space exactly as Finder shows it. Click one to open it.':
    'Il menu laterale elenca il disco del Mac e ogni disco collegato, con lo spazio libero esatto come nel Finder. Fai clic su uno per aprirlo.',
  'Counters that filter': 'Contatori che filtrano',
  'The bottom of each pane is now one row: where you are, and the counts of folders and files. Press a count to see only folders or only files.':
    'La parte bassa di ogni pannello ora è una riga sola: dove ti trovi e quante cartelle e file ci sono. Premi un contatore per vedere solo le cartelle o solo i file.',
  all: 'tutti',
  'Show folders and files': 'Mostra cartelle e file',
  'Show only folders': 'Mostra solo le cartelle',
  'Show only files': 'Mostra solo i file',
  Show: 'Mostra',
  'Hidden folders': 'Cartelle nascoste nel percorso',
  'What’s new, made for you': 'Novità su misura',
  'What’s new made for you': 'Novità su misura',
  'This panel now shows only what changed since the version you had, laid out to fit: one card or a whole grid.':
    'Questo pannello ora mostra solo cosa è cambiato rispetto alla versione che avevi, disposto su misura: una scheda sola o una griglia intera.',
  'Updates you can’t miss': 'Aggiornamenti che non ti sfuggono',
  'A badge on the menu button and a card in the side menu tell you when a new version is ready, to install with one click.':
    'Un badge sul pulsante del menu e una scheda nel menu laterale ti dicono quando è pronta una nuova versione, da installare con un clic.',
  'Automatic updates': 'Aggiornamenti automatici',
  'OpenMTP finds new versions by itself, checks they are genuine and installs them when you want.':
    'OpenMTP trova da solo le nuove versioni, controlla che siano autentiche e le installa quando vuoi.',
  'Icons and text from 80% to 130%, or fitted to the screen on small laptops.':
    'Icone e testo dall’80% al 130%, oppure adattati allo schermo sui portatili piccoli.',
  'Items, size, time taken and average speed of each copy.':
    'Elementi, dimensione, durata e velocità media di ogni copia.',
  'Each pane shows its device and how much space is left.':
    'Ogni pannello mostra il suo dispositivo e quanto spazio resta.',
  'Related settings side by side in a wide window.':
    'Le impostazioni collegate affiancate quando la finestra è larga.',
  'Settings, messages and this panel close with a click outside.':
    'Impostazioni, messaggi e questo pannello si chiudono cliccando fuori.',
  'A connection that just works': 'Una connessione che funziona e basta',
  'A reliable connection': 'Connessione affidabile',
  'OpenMTP frees the phone from the macOS services that hold on to it, and tells you why and what to do if something goes wrong.':
    'OpenMTP libera il telefono dai servizi di macOS che lo trattengono e, se qualcosa va storto, ti dice perché e cosa fare.',
  'Find yesterday’s photos or only the videos, with dates in your language’s format.':
    'Trova le foto di ieri o solo i video, con le date nel formato della tua lingua.',
  'Folder access you control': 'Accesso alle cartelle sotto controllo',
  'Before macOS asks for Desktop, Documents or Downloads, OpenMTP explains why.':
    'Prima che macOS chieda Scrivania, Documenti o Download, OpenMTP spiega perché.',
  'New in {version}': 'Novità della {version}',
  'Here is what it can do, at its best.':
    'Ecco il meglio di quello che sa fare.',
  'One new thing since version {from}, the one you had.':
    'Una novità rispetto alla versione {from} che avevi.',
  '{count} new things since version {from}, the one you had.':
    '{count} novità rispetto alla versione {from} che avevi.',
  'OpenMTP {version} is available': 'È disponibile OpenMTP {version}',
  'Downloading OpenMTP {version}': 'Sto scaricando OpenMTP {version}',
  'OpenMTP {version} is ready': 'OpenMTP {version} è pronto',
  'New version': 'Nuova versione',
  "What's new": 'Novità',
  'Update badge in the side menu':
    'Avviso degli aggiornamenti nel menu laterale',
  'Download progress': 'Avanzamento del download',
  'It takes a few seconds: OpenMTP closes and opens again, up to date.':
    'Bastano pochi secondi: OpenMTP si chiude e si riapre aggiornato.',
  'New features and fixes are waiting for you.':
    'Ti aspettano nuove funzioni e correzioni.',
  Update: 'Aggiorna',
  'A new version of OpenMTP is available':
    'È disponibile una nuova versione di OpenMTP',
  'Connect the phone to start': 'Collega il telefono per iniziare',
  'Interface size': 'Dimensione dell’interfaccia',
  'Makes icons and text larger or smaller throughout the app.':
    'Ingrandisce o rimpicciolisce icone e testo in tutta l’app.',
  'Fit to the screen': 'Adatta allo schermo',
  'Slightly smaller on small laptop screens, {size} on this screen.':
    'Un po’ più piccola sugli schermi dei portatili piccoli: {size} su questo schermo.',
  'Adjustable interface size': 'Dimensione dell’interfaccia regolabile',
  'Step {step} of {total}': 'Passo {step} di {total}',
  Back: 'Indietro',
  Next: 'Avanti',
  'Got it': 'Ho capito',
  Yesterday: 'Ieri',
  'Choose a folder on the Mac': 'Scegli una cartella sul Mac',
  'Plug the phone in with a USB data cable, unlock it and choose “File transfer” in the Android USB notification.':
    'Collega il telefono con un cavo USB per i dati, sbloccalo e scegli “Trasferimento file” nella notifica USB di Android.',
  'The first time, OpenMTP asks where to keep the photos. It remembers the folder, and you can change it whenever you like.':
    'La prima volta OpenMTP ti chiede dove tenere le foto. Ricorda la cartella, e puoi cambiarla quando vuoi.',
  'Only what’s new is copied': 'Copia solo quello che è nuovo',
  'OpenMTP compares the phone’s camera folder (DCIM) with the Mac folder and copies only the photos and videos that are missing, in the same sub-folders.':
    'OpenMTP confronta la cartella della fotocamera del telefono (DCIM) con quella del Mac e copia solo le foto e i video che mancano, nelle stesse sottocartelle.',
  'Nothing is overwritten or deleted': 'Niente viene sovrascritto o cancellato',
  'A file with the same name but different content already on the Mac is left alone and reported. Nothing is ever deleted from the phone.':
    'Se sul Mac c’è già un file con lo stesso nome ma diverso, viene lasciato com’è e segnalato. Dal telefono non viene mai cancellato nulla.',
  "What's new in OpenMTP Refined {version}":
    'Novità di OpenMTP Refined {version}',
  'Photo backup, a Transfers panel and a more colourful look.':
    'Backup delle foto, un pannello Trasferimenti e un aspetto più colorato.',
  'Photo backup in one click': 'Backup delle foto in un clic',
  'Copies to a Mac folder the phone’s new photos and videos, keeping its sub-folders. What is already on the Mac is skipped and never overwritten.':
    'Copia in una cartella del Mac le foto e i video nuovi del telefono, con le stesse sottocartelle. Quello che è già sul Mac viene saltato e mai sovrascritto.',
  'Transfers panel': 'Pannello Trasferimenti',
  'The copy in progress, the files ready to paste and the history of past copies, a click away in the phone pane.':
    'La copia in corso, i file pronti da incollare e la cronologia delle copie, a un clic nel pannello del telefono.',
  'Copies in the background': 'Copie in background',
  'A long copy shrinks into a floating pill, and macOS tells you when it ends.':
    'Una copia lunga si riduce a una pillola mobile, e macOS ti avvisa quando finisce.',
  'Your app color': 'Il colore che vuoi',
  'Blue, purple, pink, red, orange, yellow or green, or the macOS accent color: the whole app follows it.':
    'Blu, viola, rosa, rosso, arancione, giallo o verde, oppure il colore di macOS: tutta l’app lo segue.',
  'Material 3 Expressive': 'Material 3 Expressive',
  'Google Sans Flex, livelier colors and spring motion in buttons, switches, menus and tiles.':
    'Google Sans Flex, colori più vivi e movimenti a molla in pulsanti, interruttori, menu e riquadri.',
  'Also new': 'Inoltre',
  'Summary at the end of a copy': 'Riepilogo a fine copia',
  'Free space next to the device': 'Spazio libero accanto al dispositivo',
  'Two-column Settings': 'Impostazioni su due colonne',
  'Panels close with a click outside': 'I pannelli si chiudono cliccando fuori',
  'Connect the phone': 'Collega il telefono',
  'Photo backup folder': 'Cartella del backup foto',
  'Choose the Mac folder where the phone’s photos are copied.':
    'Scegli la cartella del Mac in cui copiare le foto del telefono.',
  'Use this folder': 'Usa questa cartella',
  'The phone’s camera folder (DCIM) could not be read.':
    'Non è stato possibile leggere la cartella della fotocamera del telefono (DCIM).',
  '{count} files have the same name as a different file already in the backup: they were left untouched.':
    '{count} file hanno lo stesso nome di un file diverso già presente nel backup: non sono stati toccati.',
  'Everything is already backed up: no new files.':
    'È già tutto nel backup: nessun file nuovo.',
  copied: 'copiati',
  'time taken': 'durata',
  'average speed': 'velocità media',
  'Get started': 'Inizia',
  'Files and transfers': 'File e trasferimenti',
  'Look and feel': 'Aspetto',
  'Welcome to OpenMTP Refined': 'Ti diamo il benvenuto in OpenMTP Refined',
  'Favorite folders': 'Cartelle preferite',
  Settings: 'Impostazioni',
  General: 'Generali',
  'File Manager': 'Gestione file',
  Updates: 'Aggiornamenti',
  Privacy: 'Privacy',
  Language: 'Lingua',
  English: 'Inglese',
  Italian: 'Italiano',
  'Interface font': 'Carattere dell’interfaccia',
  'Google Sans Flex (recommended)': 'Google Sans Flex (consigliato)',
  'macOS system font': 'Carattere di sistema di macOS',
  'Choose the typeface used throughout the app.':
    'Scegli il carattere usato in tutta l’app.',
  'Font preview': 'Anteprima del carattere',
  'Mac, phone, folders and files': 'Mac, telefono, cartelle e file',
  Theme: 'Aspetto',
  Light: 'Chiaro',
  Dark: 'Scuro',
  Auto: 'Automatico',
  'MTP Mode': 'Modalità MTP',
  'Enable auto device detection (USB Hotplug)':
    'Rileva automaticamente i dispositivi USB',
  Enabled: 'Attivo',
  Disabled: 'Disattivato',
  'Show hidden files': 'Mostra file nascosti',
  'View as grid': 'Vista a griglia',
  'Display overall progress on the file transfer screen':
    'Mostra l’avanzamento complessivo durante il trasferimento',
  'Show directories first': 'Mostra prima le cartelle',
  'Show status bar': 'Mostra la barra di stato',
  'Show Local Disk pane': 'Mostra il pannello del Mac',
  'Show Local Disk pane on the left side':
    'Mostra il pannello del Mac a sinistra',
  'To {device}': 'Verso {device}',
  'Use the toggles to enable or disable an item.':
    'Usa gli interruttori per attivare o disattivare un’opzione.',
  'Scroll down for more Settings.':
    'Scorri verso il basso per vedere le altre impostazioni.',
  'To calculate the overall transfer progress, files must be analyzed first. This can take from a few seconds to a few minutes.':
    'Per calcolare l’avanzamento complessivo, i file devono essere analizzati prima. L’operazione può richiedere da pochi secondi ad alcuni minuti.',
  'You can drag files from Finder to the phone pane, but not in the opposite direction.':
    'Puoi trascinare file dal Finder al pannello del telefono, ma non nella direzione opposta.',
  'Automatically check for updates':
    'Controlla automaticamente gli aggiornamenti',
  'Automatically download the new updates when available (recommended)':
    'Scarica automaticamente gli aggiornamenti disponibili (consigliato)',
  'Enable beta update channel': 'Abilita il canale beta',
  'Preview upcoming features. Beta versions may be less stable.':
    'Prova in anteprima le nuove funzioni. Le versioni beta possono essere meno stabili.',
  'Enable anonymous usage statistics gathering':
    'Condividi statistiche anonime di utilizzo',
  'We do not collect personal information or sell your data. Anonymous statistics help improve the app and fix bugs.':
    'Non raccogliamo informazioni personali e non vendiamo i tuoi dati. Le statistiche anonime aiutano a migliorare l’app e correggere i problemi.',
  'Learn more…': 'Scopri di più…',
  Close: 'Chiudi',
  Computer: 'Mac',
  Phone: 'Telefono',
  Home: 'Home',
  Desktop: 'Scrivania',
  Downloads: 'Download',
  'Removable Disks': 'Dischi rimovibili',
  Root: 'Radice',
  'Folder Up': 'Cartella precedente',
  Refresh: 'Aggiorna',
  Delete: 'Elimina',
  Storage: 'Memoria',
  'Help - FAQs': 'Aiuto',
  'Multiple selection': 'Selezione multipla',
  'Finish selection': 'Termina selezione',
  Rename: 'Rinomina',
  Copy: 'Copia',
  'Copy to Queue': 'Aggiungi alla coda',
  Paste: 'Incolla',
  'New Folder': 'Nuova cartella',
  'Open in Finder': 'Mostra nel Finder',
  Favorites: 'Preferiti',
  'Add to Favorites': 'Aggiungi ai preferiti',
  'Remove from Favorites': 'Rimuovi dai preferiti',
  'Favorites are full (max {max})': 'Preferiti pieni (massimo {max})',
  'Right-click a folder and choose Add to Favorites.':
    'Fai clic destro su una cartella e scegli “Aggiungi ai preferiti”.',
  'Folder not found': 'Cartella non trovata',
  Name: 'Nome',
  Size: 'Dimensione',
  Date: 'Data',
  Type: 'Tipo',
  Sort: 'Ordina',
  'Phone not connected': 'Telefono non collegato',
  'Connect your Android phone': 'Collega il telefono Android',
  'Connection help': 'Guida alla connessione',
  'Check again': 'Controlla di nuovo',
  'Try connection again': 'Riprova la connessione',
  'Checking USB connection…': 'Controllo della connessione USB…',
  'Connecting to your phone…': 'Connessione al telefono in corso…',
  'Keep the phone unlocked. This can take a few seconds.':
    'Tieni il telefono sbloccato: può richiedere qualche secondo.',
  'Loading…': 'Caricamento…',
  'of {total}': 'di {total}',
  'The folder is still loading: select everything when all its files are here.':
    'La cartella si sta ancora caricando: seleziona tutto quando ci sono tutti i file.',
  'The phone is busy with a copy: its folders open again when it ends.':
    'Il telefono sta copiando: potrai aprire le sue cartelle appena finisce.',
  'Connect your phone via USB and select File Transfer (MTP) mode.':
    'Collega il telefono con un cavo USB e scegli la modalità Trasferimento file (MTP).',
  'Data-capable USB Cable': 'Cavo USB per i dati',
  'Avoid charge-only USB cables.':
    'Usa un cavo USB che supporti i dati, non un cavo di sola ricarica.',
  'Unlock Screen & Keep Active': 'Schermo sbloccato e acceso',
  'Keep the phone screen unlocked.':
    'Sblocca il telefono e mantieni lo schermo acceso.',
  'Select File Transfer (MTP)': 'Modalità Trasferimento file (MTP)',
  'Open USB notification on Android.':
    'Nella notifica USB di Android scegli “Trasferimento file”.',
  'Allow Access & Try Again': 'Consenti l’accesso e riprova',
  'Accept data permission on Android and retry.':
    'Consenti l’accesso ai dati sul telefono e premi “Riprova la connessione”.',
  'Use a data-capable USB cable, not a charge-only cable.':
    'Usa un cavo USB che supporti i dati, non un cavo di sola ricarica.',
  'Unlock the phone and keep its screen on.':
    'Sblocca il telefono e mantieni lo schermo acceso.',
  'Open the USB notification and choose File transfer / Android Auto.':
    'Apri la notifica USB e scegli “Trasferimento file / Android Auto”.',
  'Accept Allow access to phone data when Android asks.':
    'Quando Android lo chiede, consenti l’accesso ai dati del telefono.',
  'Then press Try connection again above.':
    'Infine premi “Riprova la connessione” qui sopra.',
  'If it still fails, disconnect the cable, wait a moment, reconnect it and repeat the steps.':
    'Se ancora non funziona, scollega il cavo, attendi un momento, ricollegalo e ripeti i passaggi.',
  'Connection detail': 'Dettaglio connessione',
  'Another app may already be using the phone USB connection.':
    'Un’altra app potrebbe già utilizzare la connessione USB del telefono.',
  'The USB device disappeared during connection. Check the cable and USB mode on the phone.':
    'Il dispositivo USB è scomparso durante la connessione. Controlla il cavo e la modalità USB sul telefono.',
  'No MTP phone was detected. Check the USB mode and allow data access on Android.':
    'Nessun telefono MTP rilevato. Controlla la modalità USB e consenti ad Android l’accesso ai dati.',
  'Open connection guide': 'Apri la guida completa',
  Connected: 'Collegato',
  'No phone': 'Nessun telefono',
  'Another OpenMTP instance': 'Un’altra istanza di OpenMTP',
  'OpenMTP (development build)': 'OpenMTP (versione di sviluppo)',
  'The phone is in use by: {apps}': 'Il telefono è in uso da: {apps}',
  'Close {app} and try again': 'Chiudi {app} e riprova',
  'Free the phone and try again': 'Libera il telefono e riprova',
  '{app} did not quit. Close it manually, then try again.':
    '{app} non si è chiusa. Chiudila tu, poi riprova.',
  'No other app is using the phone': 'Nessun’altra app sta usando il telefono',
  'How to connect': 'Come collegarlo',
  Guide: 'Guida',
  'Technical detail': 'Dettaglio tecnico',
  'Made by {name} on GitHub': 'Creato da {name} su GitHub',
  Stars: 'Stelle',
  Forks: 'Fork',
  Repositories: 'Repository',
  Followers: 'Follower',
  'GitHub statistics are unavailable offline':
    'Statistiche GitHub non disponibili offline',
  'Updated {when}': 'Aggiornato {when}',
  Profile: 'Profilo',
  Repository: 'Repository',
  Today: 'Oggi',
  'Last 7 days': 'Ultimi 7 giorni',
  'Last 30 days': 'Ultimi 30 giorni',
  'This year': 'Quest’anno',
  'Language and font': 'Lingua e carattere',
  'How the app talks to you and looks.': 'Come l’app ti parla e come appare.',
  'Light, dark or following macOS.': 'Chiaro, scuro o come macOS.',
  'Follows the macOS appearance.': 'Segue l’aspetto di macOS.',
  'Color style': 'Stile dei colori',
  'How bold the Material 3 colors are.':
    'Quanto sono accesi i colori Material 3.',
  Classic: 'Classico',
  'Calm tonal colors and quiet surfaces.':
    'Colori tonali pacati e superfici sobrie.',
  Vibrant: 'Vivace',
  'Saturated colors and tinted surfaces.': 'Colori saturi e superfici tinte.',
  'Menu style': 'Stile dei menu',
  'The colors of the menu that opens with a right click.':
    'I colori del menu che si apre con il clic destro.',
  'Neutral, like the rest of the window.':
    'Neutro, come il resto della finestra.',
  'In the app color, so it stands out.':
    'Nel colore dell’app, per farlo risaltare.',
  'Phone connection': 'Connessione al telefono',
  'How OpenMTP talks to Android phones over USB.':
    'Come OpenMTP comunica con i telefoni Android via USB.',
  'Recommended: faster and more reliable.':
    'Consigliata: più veloce e affidabile.',
  'Older engine, for compatibility.': 'Motore precedente, per compatibilità.',
  'Connects to the phone as soon as you plug in the cable.':
    'Si collega al telefono appena attacchi il cavo.',
  'Files whose name starts with a dot, usually system files.':
    'File il cui nome inizia con un punto, di solito file di sistema.',
  'Large icons in a grid instead of a detailed list.':
    'Icone grandi in griglia invece di un elenco dettagliato.',
  Layout: 'Disposizione',
  'What the file panes show and where.': 'Cosa mostrano i pannelli e dove.',
  'Item counts and selection at the bottom of each pane.':
    'Conteggio degli elementi e selezione in fondo a ogni pannello.',
  'Keep OpenMTP up to date automatically.':
    'Mantieni OpenMTP aggiornato automaticamente.',
  'The phone is still getting ready. With many files this can take a minute or more: keep it unlocked, and tap Allow if it asks for access.':
    'Il telefono si sta ancora preparando. Con molti file può volerci anche più di un minuto: tienilo sbloccato e tocca “Consenti” se chiede l’accesso.',
  'Android shows its files only while the phone is unlocked and you have allowed access.':
    'Android mostra i file solo quando il telefono è sbloccato e hai dato il permesso di accesso.',
  'Unlock the phone screen.': 'Sblocca lo schermo del telefono.',
  'If the phone asks “Allow access to phone data?”, tap Allow.':
    'Se il telefono chiede “Consentire l’accesso ai dati del telefono?”, tocca “Consenti”.',
  'Press Try connection again.': 'Premi “Riprova la connessione”.',
  'The Mac sees the phone, but the phone did not accept the connection. This usually happens when its screen is locked or an access request is waiting on the phone.':
    'Il Mac vede il telefono, ma il telefono non ha accettato la connessione. Di solito succede quando lo schermo è bloccato o c’è una richiesta di accesso in attesa sul telefono.',
  'Unlock the phone and look for an access request: tap Allow.':
    'Sblocca il telefono e cerca la richiesta di accesso: tocca “Consenti”.',
  'In the USB notification, choose File Transfer.':
    'Nella notifica USB scegli “Trasferimento file”.',
  'If it still fails, unplug and reconnect the cable, then press Try connection again.':
    'Se ancora non funziona, scollega e ricollega il cavo, poi premi “Riprova la connessione”.',
  'The phone is locked': 'Il telefono è bloccato',
  'Unlock the phone screen and, if Android asks, tap Allow to give access to your files. Then try again.':
    'Sblocca lo schermo del telefono e, se Android lo chiede, tocca “Consenti” per dare accesso ai file. Poi riprova.',
  'More than one phone is connected': 'Sono collegati più telefoni',
  'Disconnect the other Android devices and keep only the one you want to use.':
    'Scollega gli altri dispositivi Android e lascia solo quello che vuoi usare.',
  'A different phone was connected': 'È stato collegato un telefono diverso',
  'Try the connection again to open the phone that is plugged in now.':
    'Riprova la connessione per aprire il telefono collegato adesso.',
  'Another operation is still running': 'Un’operazione è ancora in corso',
  'Wait a few seconds for it to finish, then try again.':
    'Attendi qualche secondo che finisca, poi riprova.',
  'Another app is using the phone': 'Un’altra app sta usando il telefono',
  'Close apps that access Android phones (for example Android File Transfer or Smart Switch), then try again.':
    'Chiudi le app che accedono ai telefoni Android (per esempio Android File Transfer o Smart Switch), poi riprova.',
  'No phone in File Transfer mode':
    'Nessun telefono in modalità Trasferimento file',
  'The phone did not respond': 'Il telefono non ha risposto',
  'Unlock the phone, unplug the cable and plug it back in, then choose File Transfer on the phone.':
    'Sblocca il telefono, scollega e ricollega il cavo, poi scegli “Trasferimento file” sul telefono.',
  'The connection did not work': 'La connessione non è riuscita',
  'Unlock the phone, reconnect the cable and try again.':
    'Sblocca il telefono, ricollega il cavo e riprova.',
  'The Mac does not see the phone': 'Il Mac non vede il telefono',
  'Check the cable and choose File Transfer in the USB notification on the phone.':
    'Controlla il cavo e scegli “Trasferimento file” nella notifica USB del telefono.',
  'It is the macOS Photos / Image Capture service: OpenMTP can free the phone for you.':
    'È il servizio Foto / Acquisizione Immagine di macOS: OpenMTP può liberare il telefono per te.',
  'Close it so OpenMTP can use the phone. It will be asked to quit normally, like with ⌘Q.':
    'Chiudila per permettere a OpenMTP di usare il telefono. Verrà chiusa normalmente, come con ⌘Q.',
  'macOS Image Capture / PTPCamera':
    'Acquisizione Immagine di macOS (ptpcamerad)',
  'Free of': 'liberi su',
  selected: 'selezionati',
  item: 'elemento',
  'Copy {items} to the phone': 'Copia {items} sul telefono',
  'Copy {items} to the Mac': 'Copia {items} sul Mac',
  'Already here': 'Sono già qui',
  items: 'elementi',
  folder: 'cartella',
  folders: 'cartelle',
  file: 'file',
  files: 'file',
  'in clipboard': 'negli appunti',
  'item ready': 'elemento pronto',
  'items ready': 'elementi pronti',
  'Transfer here': 'Trasferisci qui',
  'File transfer': 'Trasferimento file',
  'Checking destination': 'Controllo destinazione',
  'Preparing transfer': 'Preparazione trasferimento',
  'Transfer in progress': 'Trasferimento in corso',
  'Transfer completed': 'Trasferimento completato',
  'Transfer failed': 'Trasferimento non riuscito',
  'Transfer steps': 'Fasi del trasferimento',
  'Check destination': 'Controllo destinazione',
  'Prepare files': 'Preparazione file',
  'Transfer files': 'Trasferimento file',
  'Transfer progress': 'Avanzamento trasferimento',
  'Operation active': 'Operazione attiva',
  'Waiting for device response for {count}s':
    'In attesa della risposta del dispositivo da {count} s',
  'Diagnostic ID': 'ID diagnostica',
  'Try again': 'Riprova',
  '{count} items': '{count} elementi',
  '{count} of {total} files': '{count} di {total} file',
  'The transfer could not be completed.':
    'Non è stato possibile completare il trasferimento.',
  'The USB connection was interrupted. Unlock and reconnect the phone, then try again. The transfer queue has been preserved.':
    'La connessione USB si è interrotta. Sblocca e ricollega il telefono, poi riprova. La coda di trasferimento è stata conservata.',
  'Operation in progress. Please wait for the current task to finish.':
    'Operazione in corso. Attendi il completamento del processo prima di avviarne un altro.',
  'Device connection error. Please reconnect the USB cable and try again.':
    'Errore di connessione del dispositivo. Ricollega il cavo USB e riprova.',
  'An error occurred while setting up the Phone':
    'Si è verificato un errore durante la configurazione del telefono',
  'An error occurred while setting up the MTP Device':
    'Si è verificato un errore durante la configurazione del dispositivo MTP',
  'No Phone or MTP device found.':
    'Nessun telefono o dispositivo MTP rilevato.',
  'Unlock your Phone and refresh again':
    'Sblocca il telefono e aggiorna di nuovo',
  'Multiple MTP devices found': 'Rilevati più dispositivi MTP',
  "Accept MTP access to your Phone's storage and refresh again":
    'Consenti l’accesso MTP alla memoria del telefono e riprova',
  'An error occurred while fetching the device information':
    'Si è verificato un errore durante il recupero delle informazioni del dispositivo',
  'An error occurred while fetching the storage information':
    'Si è verificato un errore durante il recupero delle informazioni sulla memoria',
  'Your Phone storage is inaccessible.':
    'La memoria del telefono non è accessibile.',
  'Phone storage is full': 'La memoria del telefono è piena',
  'An error occurred while listing the Phone directory! Try again.':
    'Si è verificato un errore nel caricamento delle cartelle del telefono. Riprova.',
  'File not found': 'File non trovato',
  'Operation not permitted': 'Operazione non consentita',
  'The file is inaccessible': 'Il file non è accessibile',
  'Invalid path': 'Percorso non valido',
  'An error occurred while transferring the file! Try again.':
    'Si è verificato un errore durante il trasferimento del file. Riprova.',
  'An error occurred while reading the MTP file object! Try again.':
    'Si è verificato un errore durante la lettura dell’oggetto MTP. Riprova.',
  'An error occurred while sending the object! Try again.':
    'Si è verificato un errore durante l’invio dell’oggetto. Riprova.',
  'An unexpected error occurred. Please try again.':
    'Si è verificato un errore imprevisto. Riprova.',
  'Could not complete! Try again.':
    'Impossibile completare l’operazione. Riprova.',
  "Quit 'Android File Transfer' app (by Google) and Refresh.":
    'Chiudi l’app “Android File Transfer” (di Google) e aggiorna.',
  'Your Phone is not responding. Reload or reconnect the device.':
    'Il telefono non risponde. Aggiorna o ricollega il cavo.',
  'Your Phone storage is not accessible.':
    'La memoria del telefono non è accessibile.',
  'Search files and folders': 'Cerca file e cartelle',
  'Waiting for typing to finish': 'Attendo che tu finisca di scrivere\u2026',
  'Current folder': 'Cartella corrente',
  'Clear search': 'Cancella ricerca',
  'Filter by date': 'Filtra per data',
  'Filter by file type': 'Filtra per tipo di file',
  'Filter files by type': 'Filtra i file per tipo',
  'Sorting will remain unchanged':
    'L’ordinamento selezionato non verrà modificato.',
  '{count} file types selected': '{count} tipi di file selezionati',
  '{count} files': '{count} file',
  'Files without extension': 'File senza estensione',
  'No file types in this folder': 'Nessun tipo di file in questa cartella',
  'Date filter active': 'Filtro data attivo',
  'Filter files by date': 'Filtra i file per data',
  'Folders remain visible': 'Le cartelle restano visibili per la navigazione.',
  'Date field': 'Data da usare',
  'Modification date': 'Data di modifica',
  'Creation date': 'Data di creazione',
  'Creation date is unavailable over MTP':
    'Android MTP non fornisce una data di creazione affidabile.',
  'From date': 'Dal',
  'To date': 'Al',
  'Start date must be before end date':
    'La data iniziale deve precedere quella finale.',
  Reset: 'Azzera',
  Cancel: 'Annulla',
  'Apply filter': 'Applica filtro',
  'Sort by {field}': 'Ordina per {field}',
  Search: 'Cerca',
  Searching: 'Ricerca in corso…',
  'Type at least 2 characters': 'Scrivi almeno 2 caratteri',
  '{count} results': '{count} risultati',
  '{count} folders scanned': '{count} cartelle analizzate',
  'No matching files or folders': 'Nessun file o cartella corrispondente',
  'Search stopped at the safety limit':
    'Ricerca fermata al limite di sicurezza',
  'Potential USB conflict detected: {apps}. Quit the listed apps completely, then refresh the connection.':
    'Possibile conflitto USB: {apps}. Chiudi del tutto le app indicate, poi aggiorna la connessione.',
  'An error occurred while initializing the device. Unlock the phone and reconnect the USB cable.':
    'Si è verificato un errore durante l’inizializzazione del dispositivo. Sblocca il telefono e ricollega il cavo USB.',
  // app menu and updates (main process, update windows)
  'About {app}': 'Informazioni su {app}',
  'Check For Updates': 'Controlla aggiornamenti',
  'Update to version {version}…': 'Aggiorna alla versione {version}…',
  'Downloading version {version}…': 'Download della versione {version}…',
  'Install version {version} and relaunch':
    'Installa la versione {version} e riavvia',
  'Install Update from File…': 'Installa aggiornamento da file…',
  'Hide {app}': 'Nascondi {app}',
  'Hide Others': 'Nascondi gli altri',
  'Show All': 'Mostra tutti',
  Quit: 'Esci',
  Edit: 'Modifica',
  Undo: 'Annulla',
  Redo: 'Ripeti',
  Cut: 'Taglia',
  'Select All': 'Seleziona tutto',
  View: 'Vista',
  Reload: 'Ricarica',
  'Toggle Full Screen': 'Attiva/disattiva schermo intero',
  'Toggle Developer Tools': 'Strumenti per sviluppatori',
  Window: 'Finestra',
  Minimize: 'Contrai',
  'Bring All To Front': 'Porta tutto in primo piano',
  Help: 'Aiuto',
  'Report Bugs': 'Segnala un problema',
  'Keyboard Shortcuts': 'Scorciatoie da tastiera',
  'New Features And Updates': 'Novità e aggiornamenti',
  'Privacy Policy': 'Informativa sulla privacy',
  'Buy Me A Coffee!': 'Offrimi un caffè!',
  'Invite A Friend': 'Invita un amico',
  'Find Us On GitHub': 'Seguici su GitHub',
  'Progress…': 'Avanzamento…',
  'Update Error': 'Errore di aggiornamento',
  'A network error occurred. Try again!':
    'Si è verificato un errore di rete. Riprova.',
  'Something went wrong while updating the app. Try again!':
    'Qualcosa è andato storto durante l’aggiornamento. Riprova.',
  'No Updates Found': 'Nessun aggiornamento',
  'You have the latest version installed.': 'Hai già l’ultima versione.',
  'Update in progress': 'Aggiornamento in corso',
  'Another update is in progress. Do you want to restart it?':
    'È già in corso un aggiornamento. Vuoi ricominciarlo?',
  Yes: 'Sì',
  'Install Update': 'Installa aggiornamento',
  'OpenMTP {version} is ready to install.':
    'OpenMTP {version} è pronto per l’installazione.',
  'OpenMTP will quit, replace itself with the new version and open again. If you choose Later, it is installed when you quit OpenMTP.':
    'OpenMTP si chiuderà, si sostituirà con la nuova versione e si riaprirà. Se scegli Più tardi, verrà installata quando chiudi OpenMTP.',
  'Install and Relaunch': 'Installa e riapri',
  Later: 'Più tardi',
  'Install OpenMTP from a File': 'Installa OpenMTP da un file',
  Install: 'Installa',
  'OpenMTP (DMG, ZIP or app)': 'OpenMTP (DMG, ZIP o app)',
  'Install OpenMTP {version}?': 'Installare OpenMTP {version}?',
  'The installed version is {installed}. OpenMTP will quit, replace itself and open again.':
    'La versione installata è la {installed}. OpenMTP si chiuderà, si sostituirà e si riaprirà.',
  'This file could not be installed: {reason}':
    'Impossibile installare questo file: {reason}',
  'Checking For Updates': 'Controllo aggiornamenti',
  'Internet connection is unavailable.':
    'La connessione a Internet non è disponibile.',
  'Please wait…': 'Attendi…',
  'Downloading Updates': 'Download dell’aggiornamento',
  'The downloaded update is damaged (its checksum does not match). Try again later.':
    'L’aggiornamento scaricato è danneggiato (l’impronta non corrisponde). Riprova più tardi.',
  'Only an installed OpenMTP can update itself.':
    'Solo un OpenMTP installato può aggiornarsi.',
  'This is the copy of OpenMTP already installed.':
    'Questa è la copia di OpenMTP già installata.',
  'Choose a DMG, ZIP or app of OpenMTP.':
    'Scegli un DMG, uno ZIP o un’app di OpenMTP.',
  'This file does not contain OpenMTP Refined.':
    'Questo file non contiene OpenMTP Refined.',
  'The download contains version {version} instead of {expected}.':
    'Il download contiene la versione {version} invece della {expected}.',
  'No OpenMTP app was found in this file.':
    'In questo file non c’è nessuna app OpenMTP.',
  'This version of OpenMTP is not built for this Mac ({arch}).':
    'Questa versione di OpenMTP non è fatta per questo Mac ({arch}).',
  'OpenMTP is not running from an app bundle.':
    'OpenMTP non è in esecuzione da un pacchetto app.',
  "OpenMTP can't replace itself in {folder}: install the new version from the DMG instead.":
    'OpenMTP non può sostituirsi in {folder}: installa la nuova versione dal DMG.',
  'No update is ready to install.':
    'Nessun aggiornamento è pronto per l’installazione.',
  'The update server answered {status}. Try again later.':
    'Il server degli aggiornamenti ha risposto {status}. Riprova più tardi.',
  'The download stopped responding. Try again later.':
    'Il download ha smesso di rispondere. Riprova più tardi.',
  'The download was interrupted.': 'Il download si è interrotto.',
  'Software Update': 'Aggiornamento software',
  'Fetching update information…':
    'Recupero delle informazioni sull’aggiornamento…',
  'A new version of {app} is available!':
    'È disponibile una nuova versione di {app}!',
  '{release} is now available – you have {installed}. Would you like to download it now?':
    'È disponibile {release}: tu hai la {installed}. Vuoi scaricarla adesso?',
  'Release notes:': 'Note di rilascio:',
  No: 'No',
  'Select Storage': 'Scegli la memoria',
  '{mode} mode': 'Modalità {mode}',
  // rename, new folder, replace and delete dialogs
  'Rename file': 'Rinomina file',
  'Rename folder': 'Rinomina cartella',
  'Some phones don’t allow renaming.':
    'Alcuni telefoni non permettono di rinominare.',
  'File name': 'Nome del file',
  'Folder name': 'Nome della cartella',
  'New folder on the phone': 'Nuova cartella sul telefono',
  'New folder on this Mac': 'Nuova cartella su questo Mac',
  Create: 'Crea',
  'Enter a name': 'Scrivi un nome',
  'Enter a folder name': 'Scrivi il nome della cartella',
  'A name can’t contain {characters}': 'Il nome non può contenere {characters}',
  '“{name}” already exists here': '“{name}” esiste già qui',
  'Replace existing items?': 'Sostituire gli elementi esistenti?',
  'Items with the same name are already here: files will be replaced and folders merged.':
    'Qui ci sono già elementi con lo stesso nome: i file verranno sostituiti e le cartelle unite.',
  Replace: 'Sostituisci',
  // developer mode (version pressed seven times, developer tools)
  '1 more press': 'Ancora 1 tocco',
  '{count} more presses': 'Ancora {count} tocchi',
  'You are now a developer': 'Ora sei uno sviluppatore',
  'Open the developer tools': 'Apri gli strumenti per sviluppatori',
  Version: 'Versione',
  'Developer tools': 'Strumenti per sviluppatori',
  'Version {version} · only on this Mac':
    'Versione {version} · solo su questo Mac',
  'To open these tools again, press the version in the side menu.':
    'Per riaprire questi strumenti premi la versione nel menu laterale.',
  'Turn off': 'Disattiva',
  'Transfer window': 'Finestra di trasferimento',
  'The real dialog and pill with a made-up copy: no phone needed.':
    'La finestra e la pillola vere con una copia inventata: non serve il telefono.',
  Direction: 'Direzione',
  'Phone → Mac': 'Telefono → Mac',
  'Mac → Phone': 'Mac → Telefono',
  'Show a state': 'Mostra uno stato',
  Conflict: 'Conflitto',
  'Phone stopped': 'Telefono fermo',
  'In the background': 'In background',
  Completed: 'Completata',
  'With a note': 'Con nota',
  Error: 'Errore',
  'Play the whole copy': 'Riproduci tutta la copia',
  'Close the copy': 'Chiudi la copia',
  'Fake phone': 'Telefono finto',
  'A phone with photos, videos and folders that answers like a real one: browse, select, drag and copy with everything the app does.':
    'Un telefono con foto, video e cartelle che risponde come uno vero: naviga, seleziona, trascina e copia con tutto quello che fa l’app.',
  'Use the fake phone instead of the USB one':
    'Usa il telefono finto al posto di quello USB',
  Model: 'Modello',
  'SD card': 'Scheda SD',
  'With SD card': 'Con scheda SD',
  'Internal memory only': 'Solo memoria interna',
  'When it connects': 'Quando si collega',
  Locked: 'Bloccato',
  'Allow access': 'Consenti accesso',
  'USB mode': 'Modalità USB',
  'Two phones': 'Due telefoni',
  'No storage': 'Nessuna memoria',
  'During the next copies': 'Durante le prossime copie',
  None: 'Nessun problema',
  'Stops for a while': 'Si ferma per un po’',
  'Breaks at 60%': 'Si interrompe al 60%',
  'Storage full': 'Memoria piena',
  'Copy speed': 'Velocità di copia',
  Slow: 'Lenta',
  Normal: 'Normale',
  Fast: 'Veloce',
  'Connect again': 'Ricollega',
  'Restore its files': 'Ripristina i suoi file',
  'Copies from the fake phone write small test pictures on the Mac, in the folder you paste into; copies to it stay in memory until the app is closed.':
    'Le copie dal telefono finto scrivono piccole immagini di prova sul Mac, nella cartella in cui incolli; quelle verso il telefono restano in memoria finché non chiudi l’app.',
  'Screens and messages': 'Schermate e messaggi',
  'Open the app’s panels and messages as users see them.':
    'Apri i pannelli e i messaggi dell’app come li vedono gli utenti.',
  'What’s new': 'Novità',
  'First launch': 'Prima apertura',
  'Updating from {version}': 'Aggiornando dalla {version}',
  'Next version ({version})': 'Prossima versione ({version})',
  'App update in the side menu': 'Aggiornamento nel menu laterale',
  Available: 'Disponibile',
  Downloading: 'In download',
  'Ready to install': 'Pronto da installare',
  'Back to the real one': 'Torna a quello vero',
  Dialogs: 'Finestre',
  'Photo backup guide': 'Guida al backup foto',
  'Access to a protected folder': 'Accesso a una cartella protetta',
  'Messages at the bottom': 'Messaggi in basso',
  Success: 'Successo',
  Information: 'Informazione',
  'Test message: all went well.': 'Messaggio di prova: è andato tutto bene.',
  'Test message: something to know.': 'Messaggio di prova: una cosa da sapere.',
  'Test message: something went wrong.':
    'Messaggio di prova: qualcosa è andato storto.',
  Look: 'Aspetto',
  'Switch quickly to check every screen in every look.':
    'Cambia al volo per controllare ogni schermata in ogni aspetto.',
  Style: 'Stile',
  Color: 'Colore',
  Typeface: 'Carattere',
  System: 'Di sistema',
  // transfer dialog ("living shape")
  'Transfer cancelled': 'Copia annullata',
  Cancelled: 'Annullata',
  Stopping: 'In arresto',
  'Stopping…': 'Mi fermo…',
  'Start again': 'Ricomincia',
  'Finishing the current file, then stopping…':
    'Finisco il file in corso, poi mi fermo…',
  'of {total} files': 'di {total} file',
  'copied before stopping': 'copiati prima di fermarsi',
  'The files already copied stay in “{folder}”. To finish the copy, press Start again: you will be asked whether to replace the ones already there.':
    'I file già copiati restano in “{folder}”. Per finire la copia premi Ricomincia: ti chiederò se sostituire quelli già presenti.',
  'Waiting for the device': 'In attesa del dispositivo',
  'Some items are already here': 'Alcuni elementi ci sono già',
  'Looking at “{folder}”': 'Controllo di “{folder}”',
  'Listing the files and folders to copy':
    'Elenco dei file e delle cartelle da copiare',
  '{sent} of {total} files': '{sent} di {total} file',
  paused: 'in pausa',
  '{time} left': '{time} rimasti',
  'a few seconds': 'pochi secondi',
  'Your choice': 'Scegli tu',
  'Copy nothing': 'Non copiare nulla',
  Merge: 'Unisci',
  'Keep both': 'Tieni entrambi',
  Skip: 'Salta',
  Folder: 'Cartella',
  'Same size ({size}): probably already copied':
    'Stessa dimensione ({size}): probabilmente è già copiato',
  'Here {there}, new {new}': 'Qui {there}, nuovo {new}',
  'the two folders are merged': 'le due cartelle vengono unite',
  'the one in “{folder}” is replaced': 'quello in “{folder}” viene sostituito',
  'the new one is copied as “{name}”': 'il nuovo viene copiato come “{name}”',
  'it stays as it is': 'resta com’è',
  '1 item is already in “{folder}”.': '1 elemento c’è già in “{folder}”.',
  '{count} items are already in “{folder}”.':
    '{count} elementi ci sono già in “{folder}”.',
  'Choose what to do with each one; the copy starts when you press Continue.':
    'Scegli cosa fare con ciascuno; la copia parte quando premi Continua.',
  'For now nothing is copied: choose what to do with each one.':
    'Per ora non viene copiato nulla: scegli cosa fare con ciascuno.',
  'For all': 'Per tutti',
  '1 new': '1 nuovo',
  '1 replaced': '1 sostituito',
  '1 kept both': '1 tenuto in doppio',
  '1 skipped': '1 saltato',
  '{count} kept both': '{count} tenuti in doppio',
  '{count} new': '{count} nuovi',
  '{count} replaced': '{count} sostituiti',
  '{count} skipped': '{count} saltati',
  'working out the time left': 'calcolo del tempo rimasto',
  '{sent} of {total} files copied': '{sent} di {total} file copiati',
  'stopped at {size}': 'fermata a {size}',
  'Copy paused': 'Copia in pausa',
  Waiting: 'In attesa',
  Interrupted: 'Interrotta',
  Check: 'Controllo',
  Preparation: 'Preparazione',
  'Replace and merge': 'Sostituisci e unisci',
  'Items with the same name are already in “{folder}”.':
    'In “{folder}” ci sono già elementi con lo stesso nome.',
  'The copy waits for your choice: if you continue, files are replaced and folders merged.':
    'La copia aspetta la tua scelta: se continui, i file vengono sostituiti e le cartelle unite.',
  'Delete permanently?': 'Eliminare definitivamente?',
  'Move to Trash': 'Sposta nel Cestino',
  'Move to Trash?': 'Spostare nel Cestino?',
  'The selected items will be moved to the Trash.':
    'Gli elementi selezionati verranno spostati nel Cestino.',
  'See your selection at a glance': 'Selezione a colpo d’occhio',
  'Smooth Material 3 motion into the background pill, Cancel with resume, steady time left and stronger USB handling for big videos.':
    'Animazione Material 3 fluida verso la pillola in background, tasto Annulla con ripresa, tempo rimasto stabile e copie più solide per i video grandi.',
  'When files already exist at the destination, choose for each one to replace, keep both or skip.':
    'Quando un file è già presente a destinazione, decidi per ciascuno se sostituirlo, tenerli entrambi o saltarlo.',
  'Bundled OpenDyslexic font offline and a dedicated High contrast (Material 3 AAA) switch in Settings.':
    'Font OpenDyslexic incluso offline e interruttore dedicato Alto contrasto (Material 3 AAA) nelle Impostazioni.',
  'Live count and size chips next to Sort by, Finder-accurate Cmd/Shift selection and Esc or empty-space click to clear.':
    'Targhette con numero e peso accanto a Ordina per, selezione Cmd/Shift precisa stile Finder e deselezione con Esc o clic nello spazio vuoto.',
  'Move to Trash from the context menu': 'Sposta nel Cestino dal tasto destro',
  'Right-click Mac files to send them straight to the Trash, or delete items on the phone.':
    'Fai clic destro sui file del Mac per mandarli subito nel Cestino, oppure elimina elementi dal telefono.',
  'OpenDyslexic (dyslexia-friendly)':
    'OpenDyslexic (alta leggibilità dislessia)',
  'High contrast': 'Alto contrasto',
  'Boosts text and control contrast to Material 3 AAA levels. Also follows macOS Increase Contrast.':
    'Aumenta il contrasto di testi e controlli ai livelli Material 3 AAA. Segue anche “Aumenta contrasto” di macOS.',
  'Accessibility: OpenDyslexic and High contrast':
    'Accessibilità: OpenDyslexic e Alto contrasto',
  'OpenDyslexic & High contrast': 'OpenDyslexic e Alto contrasto',
  'OpenDyslexic is now bundled offline in Settings → Interface font, alongside a dedicated High contrast toggle for Material 3 AAA legibility.':
    'OpenDyslexic è ora incluso offline in Impostazioni → Carattere dell’interfaccia, insieme all’interruttore dedicato Alto contrasto per la leggibilità Material 3 AAA.',
  'The selected items will be deleted from the phone. You can’t undo this.':
    'Gli elementi selezionati verranno eliminati dal telefono. Non si può annullare.',
  'The selected items will be deleted from this Mac without going to the Trash. You can’t undo this.':
    'Gli elementi selezionati verranno eliminati da questo Mac senza passare dal Cestino. Non si può annullare.',
};

const dictionaries = {
  [APP_LANGUAGE_TYPE.english]: {},
  [APP_LANGUAGE_TYPE.italian]: italian,
};

export function translate(language, key, values = {}) {
  let targetKey = key;
  let targetValues = values;

  if (
    typeof key === 'string' &&
    key.startsWith('Potential USB conflict detected: ') &&
    key.includes(
      '. Quit the listed apps completely, then refresh the connection.'
    )
  ) {
    const apps = key
      .replace('Potential USB conflict detected: ', '')
      .replace(
        '. Quit the listed apps completely, then refresh the connection.',
        ''
      );

    targetKey =
      'Potential USB conflict detected: {apps}. Quit the listed apps completely, then refresh the connection.';
    targetValues = { apps, ...values };
  }

  const dictionary = dictionaries[language] || dictionaries.en;

  if (targetValues.apps && targetKey !== key) {
    targetValues = {
      ...targetValues,
      apps: String(targetValues.apps)
        .split(', ')
        .map((appName) => dictionary[appName] || appName)
        .join(', '),
    };
  }

  let template = dictionary[targetKey] || targetKey;

  // Fallback for dynamic strings replacing 'Phone' with 'smartphone' in Italian
  if (
    language === APP_LANGUAGE_TYPE.italian &&
    template === key &&
    typeof key === 'string' &&
    key.includes(' Phone ')
  ) {
    const normalizedKey = key.replace(/ Phone /g, ' MTP Device ');

    if (dictionary[normalizedKey]) {
      template = dictionary[normalizedKey];
    }
  }

  return Object.keys(targetValues).reduce(
    (text, name) =>
      text.replace(new RegExp(`\\{${name}\\}`, 'g'), targetValues[name]),
    template
  );
}

export function deviceLabel(language, deviceType) {
  return translate(
    language,
    deviceType === DEVICE_TYPE.local ? 'Computer' : 'Phone'
  );
}

export function getDeviceBrand(manufacturer = '') {
  const normalized = manufacturer.toLowerCase();
  const brands = [
    ['samsung', 'Samsung'],
    ['google', 'Google'],
    ['xiaomi', 'Xiaomi'],
    ['redmi', 'Redmi'],
    ['oneplus', 'OnePlus'],
    ['huawei', 'Huawei'],
    ['motorola', 'Motorola'],
    ['oppo', 'OPPO'],
    ['realme', 'realme'],
    ['sony', 'Sony'],
    ['nothing', 'Nothing'],
  ];
  const match = brands.find(([needle]) => normalized.indexOf(needle) !== -1);

  if (match) {
    return match[1];
  }

  return manufacturer
    .replace(/electronics|corporation|corp\.?|co\.?|ltd\.?/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}
