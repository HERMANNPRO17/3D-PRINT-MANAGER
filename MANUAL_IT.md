# Manuale utente — 3D PRINT MANAGER V3.0.2
**Hermannpro#17** · 7 dicembre 2026

## Installazione e aggiornamento
Prima di aggiornare, esportare il backup da Stampanti e dati. Estrarre lo ZIP in una cartella, aprire AVVIA APP.cmd oppure index.html. Per mantenere il collegamento desktop eseguire CREA ICONA DESKTOP.vbs. Se l'archivio non compare, importare il backup. Non cancellare la vecchia cartella prima della verifica. I dati sono locali al browser, non sincronizzati fra dispositivi.

## Configurazione
In Stampanti e dati impostare profili, potenza, tariffa e costi. In Manutenzione registrare le ore totali e gli intervalli dei componenti. Gli intervalli sono stime modificabili, non prescrizioni del produttore.

## Magazzino
In Bobine registrare materiale, colore, produttore, peso e prezzo. Il numero progressivo identifica la bobina. In Materiali extra e Ricambi registrare articoli e giacenze, usando i movimenti per carico e scarico. HOME mostra valori e consumi; Movimenti mostra lo storico. Le statistiche dei filamenti sono stime basate sui pesi registrati.

## Preventivi e produzione
Creare un preventivo, selezionare stampante e bobine, inserire tempi, quantità e componenti. È possibile importare file G-code e 3MF compatibili. Salvare e confermare il preventivo. In Ordini e produzione avviare la produzione, poi completare e scaricare indicando grammi, extra e ore effettivi. Verificare le giacenze e le ore macchina prima della conferma. Registrare la consegna. Non usare anche i vecchi comandi di scarico per lo stesso ordine: la protezione impedisce scarichi ripetuti. Il costo materiali effettivo non equivale al costo totale effettivo.

## Manutenzione e backup
Registrare interventi e ricambi utilizzati nella sezione Manutenzione. Controllare le ore e gli avvisi. Esportare regolarmente il backup da Stampanti e dati e conservarlo fuori dalla cartella del programma. Verificare il ripristino prima di eliminare copie precedenti.

## Limiti
Unificazione manuale duplicati, storno produzione e confronto completo preventivo/consuntivo non inclusi. Le differenze di maiuscole e spazi sono normalizzate; verificare manualmente gli articoli simili. Nessun collegamento live alla stampante.

### Consultazione ordini
In Ordini e produzione, selezionare **Apri ordine** per consultare gli ordini confermati, in produzione, completati o consegnati. La scheda mostra il totale salvato, le parti, i filamenti, gli extra e, quando disponibili, i consumi e le ore effettive. **Stampa / PDF** apre il riepilogo stampabile. **Modifica ordine** è disponibile soltanto prima della gestione della produzione e in assenza di scarichi precedenti. La consultazione non modifica le giacenze.

## V3.0.2 — Ordine commerciale
In Ordini e produzione, aprire Dati ordine per registrare fornitore, dati cliente, evasione prevista, pagamento e note. Stampa ordine commerciale produce un documento A4 con progressivo autonomo, riferimento preventivo, date, quantità, prezzi, imponibile, IVA e totale. La scheda tecnica rimane separata. Gli ordini storici privi del dettaglio economico salvato non possono essere stampati commercialmente senza verifica del preventivo originale. Il progressivo viene assegnato alla conferma dei nuovi ordini o al salvataggio dei dati commerciali degli ordini storici.

### Preventivo commerciale A4
La stampa e l'esportazione HTML del preventivo mostrano descrizioni commerciali, quantità, prezzi unitari, importi, imponibile, IVA e totale. Le informazioni tecniche rimangono nel gestionale. I preventivi confermati con dettaglio economico salvato utilizzano tale dettaglio. I dati commerciali aggiuntivi sono mostrati se presenti nell'archivio.

### Duplica preventivo
In Preventivi salvati, scegliere Duplica preventivo e confermare. Si apre una nuova bozza modificabile, senza numero, data, ordine, esito economico o consumi precedenti. Il numero viene assegnato al salvataggio; il preventivo originale e le giacenze restano invariati. Verificare prezzi e disponibilità prima della conferma.

### Recupera prezzi storici
Per preventivi precedenti senza dettaglio commerciale, selezionare Recupera prezzi storici. Il programma ricalcola le righe e richiede conferma esplicita solo se il totale coincide con quello salvato. I prezzi ricostruiti non sono prezzi storici certificati. In caso di differenza il recupero è bloccato; verificare i dati originali. Nessun movimento di magazzino viene generato.

### Stati degli ordini
Ordini e produzione offre filtri con contatori: In lavorazione, Evasi, Sospesi, Annullati e Tutti. Le bozze restano nei preventivi. Sospendi e Riprendi conservano lo stato produttivo; Annulla ordine annulla senza cancellare lo storico o restituire consumi già registrati. Gli ordini consegnati sono classificati come evasi.

### V3.0.3 – Manutenzione semplificata
Da Stampanti e dati o Manutenzione, scegliere Gestisci manutenzione. Inserire ore attuali, data, ricambi dal menu a tendina, quantità e note. Associare il contatore del componente se si desidera registrarne la durata e azzerarlo. Sono ammessi più ricambi o manutenzione ordinaria senza ricambi. Il salvataggio verifica le giacenze e aggiorna inventario e storico.
