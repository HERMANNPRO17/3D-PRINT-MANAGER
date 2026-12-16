# 3D PRINT MANAGER V3.0.2

![3D PRINT MANAGER — official logo](logo-official.png)

**Standalone Edition · by Hermannpro#17 · 7 December 2026**

[Download / Scarica](https://github.com/HERMANNPRO17/3D-PRINT-MANAGER/releases) · [Manuale italiano](MANUAL_IT.md) · [English manual](MANUAL_EN.md) · [License](LICENSE)

## Italiano

Software per gestire costi, preventivi, magazzino, produzione e manutenzione delle stampanti 3D, dedicato ai maker.

| Funzione | Descrizione |
| --- | --- |
| Preventivi | Calcolo costi e importazione di G-code e 3MF compatibili |
| Produzione | Conferma ordine, lavorazione, scarico materiali e consegna |
| Filamenti | Numerazione permanente delle bobine, pesi e consumi stimati |
| Magazzino | Materiali extra, ricambi e storico movimenti |
| Manutenzione | Ore macchina, intervalli modificabili e interventi |
| Interfaccia | Italiano e inglese, tema chiaro e scuro |

### Installazione

1. Scarica lo ZIP dalla sezione Releases ed estrailo.
2. Apri `index.html` oppure `AVVIA APP.cmd` su Windows.
3. Configura stampanti e magazzino.
4. Esporta regolarmente un backup da Stampanti e dati.

Non richiede server o account. I dati sono locali al browser; non sono sincronizzati fra dispositivi. Prima di aggiornare, esporta un backup e verifica il ripristino.

## English

A standalone tool for makers to manage 3D printing costs, quotations, inventory, production and printer maintenance.

| Feature | Description |
| --- | --- |
| Quotations | Cost calculation and compatible G-code and 3MF import |
| Production | Order confirmation, production, stock issue and delivery |
| Filaments | Permanent spool IDs, weights and estimated consumption |
| Inventory | Extras, spare parts and stock movement history |
| Maintenance | Printer hours, editable service intervals and service records |
| Interface | Italian and English, light and dark themes |

### Getting started

1. Download and extract the ZIP from Releases.
2. Open `english.html` in your browser.
3. Configure printers and inventory.
4. Export regular backups from Printers and data.

No server or account required. Data stays in the local browser; there is no cross-device synchronization. Export a backup before upgrading and verify restoration.

## V3.0.2 — Order details / Dettaglio ordini

### Consultazione ordini
In Ordini e produzione, selezionare **Apri ordine** per consultare gli ordini confermati, in produzione, completati o consegnati. La scheda mostra il totale salvato, le parti, i filamenti, gli extra e, quando disponibili, i consumi e le ore effettive. **Stampa / PDF** apre il riepilogo stampabile. **Modifica ordine** è disponibile soltanto prima della gestione della produzione e in assenza di scarichi precedenti. La consultazione non modifica le giacenze.

### Order details
In Orders and production, select **Open order** to view confirmed, in-production, completed or delivered orders. The details show the saved quotation total, print parts, filament, extras and recorded consumption and hours when available. **Print / PDF** opens a printable summary. **Edit order** is available only before production management begins and when no previous stock issues exist. Viewing does not change inventory.

## Screenshots / Schermate

Screenshots from V3.0 / Schermate della V3.0.

### Dashboard / Panoramica laboratorio

![Dashboard / Panoramica laboratorio](Screenshot%202026-12-07%20095818.png)

### Cost estimation / Preventivo

![Cost estimation / Preventivo](Screenshot%202026-12-07%20095931.png)

### Orders & production / Ordini e produzione

![Orders & production / Ordini e produzione](Screenshot%202026-12-07%20100034.png)

### Filament inventory / Bobine

![Filament inventory / Bobine](Screenshot%202026-12-07%20100117.png)

### Extra materials / Materiali extra

![Extra materials / Materiali extra](Screenshot%202026-12-07%20100154.png)

### Spare parts / Ricambi

![Spare parts / Ricambi](Screenshot%202026-12-07%20100230.png)

### Scheduled maintenance / Manutenzione

![Scheduled maintenance / Manutenzione](Screenshot%202026-12-07%20100301.png)

### Stock movements / Movimenti

![Stock movements / Movimenti](Screenshot%202026-12-07%20100330.png)

## Documentation / Documentazione

- [Manuale italiano](MANUAL_IT.md)
- [English user manual](MANUAL_EN.md)
- [Technical notes](TECHNICAL.md)

## Limitations / Limiti

No live printer connection, manual duplicate merging, production reversal or complete estimated-versus-actual cost comparison. Maintenance intervals and filament consumption figures are estimates.

Nessun collegamento live alle stampanti, unificazione manuale duplicati, storno produzione o confronto completo preventivo/consuntivo. Intervalli di manutenzione e consumi dei filamenti sono stime.

## License / Licenza

[PolyForm Noncommercial License 1.0.0](LICENSE) — free for permitted noncommercial use.

© 2026 Hermannpro#17

## V3.0.2 — Ordine commerciale
In Ordini e produzione, aprire Dati ordine per registrare fornitore, dati cliente, evasione prevista, pagamento e note. Stampa ordine commerciale produce un documento A4 con progressivo autonomo, riferimento preventivo, date, quantità, prezzi, imponibile, IVA e totale. La scheda tecnica rimane separata. Gli ordini storici privi del dettaglio economico salvato non possono essere stampati commercialmente senza verifica del preventivo originale. Il progressivo viene assegnato alla conferma dei nuovi ordini o al salvataggio dei dati commerciali degli ordini storici.

## V3.0.2 — Commercial order
In Orders and production, open Order details to enter supplier, customer details, expected fulfilment, payment and notes. Print commercial order produces an A4 document with independent numbering, quotation reference, dates, quantities, prices, net total, VAT and grand total. The technical sheet remains separate. Historical orders without saved price details require verification of the original quotation before commercial printing. Numbers are assigned on confirmation of new orders or when saving commercial details for historical orders.

### Preventivo commerciale A4
La stampa e l'esportazione HTML del preventivo mostrano descrizioni commerciali, quantità, prezzi unitari, importi, imponibile, IVA e totale. Le informazioni tecniche rimangono nel gestionale. I preventivi confermati con dettaglio economico salvato utilizzano tale dettaglio. I dati commerciali aggiuntivi sono mostrati se presenti nell'archivio.

### Commercial A4 quotation
Quotation printing and HTML export show commercial descriptions, quantities, unit prices, amounts, net total, VAT and grand total. Technical information remains in the application. Confirmed quotations with a saved financial snapshot use that snapshot. Additional commercial details appear when available in the archive.

### Duplica preventivo
In Preventivi salvati, scegliere Duplica preventivo e confermare. Si apre una nuova bozza modificabile, senza numero, data, ordine, esito economico o consumi precedenti. Il numero viene assegnato al salvataggio; il preventivo originale e le giacenze restano invariati. Verificare prezzi e disponibilità prima della conferma.

### Duplicate quote
In Saved quotes, select Duplicate quote and confirm. A new editable draft opens without the original number, date, order, financial result or consumption history. A new number is assigned on saving; the original quotation and stock remain unchanged. Review prices and availability before confirmation.

### Recupera prezzi storici
Per preventivi precedenti senza dettaglio commerciale, selezionare Recupera prezzi storici. Il programma ricalcola le righe e richiede conferma esplicita solo se il totale coincide con quello salvato. I prezzi ricostruiti non sono prezzi storici certificati. In caso di differenza il recupero è bloccato; verificare i dati originali. Nessun movimento di magazzino viene generato.

### Recover historical prices
For legacy quotations without commercial details, select Recover historical prices. The application reconstructs lines and requests explicit confirmation only when the total matches the saved total. Reconstructed prices are not verified historical prices. If totals differ, recovery is blocked; verify original data. No stock movement is generated.

### Stati degli ordini
Ordini e produzione offre filtri con contatori: In lavorazione, Evasi, Sospesi, Annullati e Tutti. Le bozze restano nei preventivi. Sospendi e Riprendi conservano lo stato produttivo; Annulla ordine annulla senza cancellare lo storico o restituire consumi già registrati. Gli ordini consegnati sono classificati come evasi.

### Order statuses
Orders and production offers filters with counts: In progress, Fulfilled, Suspended, Cancelled and All. Drafts remain in quotations. Suspend and Resume preserve production status; Cancel order retains history and does not return recorded consumption. Delivered orders are classified as fulfilled.

### V3.0.3 – Manutenzione semplificata
Da Stampanti e dati o Manutenzione, scegliere Gestisci manutenzione. Inserire ore attuali, data, ricambi dal menu a tendina, quantità e note. Associare il contatore del componente se si desidera registrarne la durata e azzerarlo. Sono ammessi più ricambi o manutenzione ordinaria senza ricambi. Il salvataggio verifica le giacenze e aggiorna inventario e storico.

### V3.0.3 – Simplified maintenance
From Printers and data or Maintenance, select Manage maintenance. Enter current hours, date, spare parts from the dropdown, quantities and notes. Link a component counter to record its lifetime and reset it. Multiple parts or routine maintenance without parts are supported. Saving checks stock and updates inventory and history.
