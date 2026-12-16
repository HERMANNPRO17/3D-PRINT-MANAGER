# User manual — 3D PRINT MANAGER V3.0.2
**Hermannpro#17** · 7 December 2026

## Installation and upgrade
Export a backup from Printers and data before upgrading. Extract the ZIP and open AVVIA APP.cmd or english.html. Run CREA ICONA DESKTOP.vbs to create a Windows shortcut. Restore your backup if the archive is missing. Keep the old folder until verified. Data is local to the browser and is not synced between devices.

## Setup
Configure printer profiles, power, energy rates and costs in Printers and data. Enter total printer hours and component service intervals in Maintenance. Intervals are editable estimates, not manufacturer requirements.

## Inventory
Register spools with material, colour, manufacturer, weight and price. Each spool has a permanent registration number. Register extras and spare parts and use stock movements to adjust quantities. HOME displays inventory values and estimated filament consumption. Stock movements shows the history.

## Quotes and production
Create a quote, select printers and spools, enter times, quantities and components. Compatible G-code and 3MF files can be imported. Save and confirm the quote. In Orders and production, start production, then complete and issue stock with actual grams, extras and printer hours. Check stock and printer hours before confirming. Mark the order delivered. Do not also use legacy issue commands for the same order: duplicate issues are blocked. Actual material cost is not the full actual production cost.

## Maintenance and backup
Record service and replacement parts in Maintenance. Review hours and alerts. Export regular backups from Printers and data and keep them outside the application folder. Verify restoration before deleting old copies.

## Limitations
Manual duplicate merging, production reversal and full estimated-versus-actual cost comparison are not included. Case and whitespace are normalized; inspect similar items manually. No live printer connection.

### Order details
In Orders and production, select **Open order** to view confirmed, in-production, completed or delivered orders. The details show the saved quotation total, print parts, filament, extras and recorded consumption and hours when available. **Print / PDF** opens a printable summary. **Edit order** is available only before production management begins and when no previous stock issues exist. Viewing does not change inventory.

## V3.0.2 — Commercial order
In Orders and production, open Order details to enter supplier, customer details, expected fulfilment, payment and notes. Print commercial order produces an A4 document with independent numbering, quotation reference, dates, quantities, prices, net total, VAT and grand total. The technical sheet remains separate. Historical orders without saved price details require verification of the original quotation before commercial printing. Numbers are assigned on confirmation of new orders or when saving commercial details for historical orders.

### Commercial A4 quotation
Quotation printing and HTML export show commercial descriptions, quantities, unit prices, amounts, net total, VAT and grand total. Technical information remains in the application. Confirmed quotations with a saved financial snapshot use that snapshot. Additional commercial details appear when available in the archive.

### Duplicate quote
In Saved quotes, select Duplicate quote and confirm. A new editable draft opens without the original number, date, order, financial result or consumption history. A new number is assigned on saving; the original quotation and stock remain unchanged. Review prices and availability before confirmation.

### Recover historical prices
For legacy quotations without commercial details, select Recover historical prices. The application reconstructs lines and requests explicit confirmation only when the total matches the saved total. Reconstructed prices are not verified historical prices. If totals differ, recovery is blocked; verify original data. No stock movement is generated.

### Order statuses
Orders and production offers filters with counts: In progress, Fulfilled, Suspended, Cancelled and All. Drafts remain in quotations. Suspend and Resume preserve production status; Cancel order retains history and does not return recorded consumption. Delivered orders are classified as fulfilled.

### V3.0.3 – Simplified maintenance
From Printers and data or Maintenance, select Manage maintenance. Enter current hours, date, spare parts from the dropdown, quantities and notes. Link a component counter to record its lifetime and reset it. Multiple parts or routine maintenance without parts are supported. Saving checks stock and updates inventory and history.
