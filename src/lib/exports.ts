import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {Booking, BookingStatus, DriverProfile} from '../types';
import {BOOKING_STATUSES, SERVICE_TYPES} from './constants';
import {
  formatCurrency,
  formatDateShortFR,
  formatDuration,
  getBookingEndTime,
  sortBookings,
} from './dateUtils';

function escapeICS(text: string): string {
  return (text || '')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

function toICSDateTime(dateISO: string, timeHHMM: string): string {
  const [y, m, d] = dateISO.split('-');
  const [hh, mm] = timeHHMM.split(':');
  return `${y}${m}${d}T${hh}${mm}00`;
}

function bookingToICSEvent(booking: Booking): string {
  const endTime = getBookingEndTime(booking);
  const service = SERVICE_TYPES[booking.serviceType].label;
  const status = BOOKING_STATUSES[booking.status].label;
  const descriptionParts = [
    `Client : ${booking.clientName}`,
    booking.clientPhone ? `Téléphone : ${booking.clientPhone}` : '',
    `Prestation : ${service}`,
    `Départ : ${booking.pickupAddress}`,
    `Destination : ${booking.destination}`,
    `Tarif prévu : ${formatCurrency(booking.price)}`,
    `Battement après course : ${booking.bufferMinutes} min`,
    `Statut : ${status}`,
    booking.notes ? `Notes : ${booking.notes}` : '',
  ].filter(Boolean);

  const lines = [
    'BEGIN:VEVENT',
    `UID:${booking.id}@vtc-planning.local`,
    `DTSTAMP:${toICSDateTime(new Date().toISOString().slice(0, 10), new Date().toTimeString().slice(0, 5))}`,
    `DTSTART:${toICSDateTime(booking.date, booking.pickupTime)}`,
    `DTEND:${toICSDateTime(booking.date, endTime)}`,
    `SUMMARY:${escapeICS(`${service} — ${booking.clientName}`)}`,
    `LOCATION:${escapeICS(booking.pickupAddress)}`,
    `DESCRIPTION:${escapeICS(descriptionParts.join('\n'))}`,
    booking.status === BookingStatus.CANCELLED ? 'STATUS:CANCELLED' : 'STATUS:CONFIRMED',
  ];

  if (booking.reminderMinutes > 0 && booking.status !== BookingStatus.CANCELLED) {
    lines.push(
      'BEGIN:VALARM',
      `TRIGGER:-PT${booking.reminderMinutes}M`,
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeICS(`Course VTC dans ${booking.reminderMinutes} min : ${booking.clientName}`)}`,
      'END:VALARM'
    );
  }

  lines.push('END:VEVENT');
  return lines.join('\r\n');
}

export function downloadICS(bookings: Booking[], filename = 'vtc-planning.ics'): void {
  const sorted = sortBookings(bookings);
  const cal = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//VTC-PLANNING//barbeiroorganizado.online//FR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:VTC-PLANNING',
    ...sorted.map(bookingToICSEvent),
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([cal], {type: 'text/calendar;charset=utf-8'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function getGoogleCalendarUrl(booking: Booking): string {
  const endTime = getBookingEndTime(booking);
  const dates = `${toICSDateTime(booking.date, booking.pickupTime)}/${toICSDateTime(booking.date, endTime)}`;
  const service = SERVICE_TYPES[booking.serviceType].label;
  const details = [
    `Client : ${booking.clientName} (${booking.clientPhone})`,
    `Départ : ${booking.pickupAddress}`,
    `Destination : ${booking.destination}`,
    `Tarif prévu : ${formatCurrency(booking.price)}`,
    booking.notes ? `Notes : ${booking.notes}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${service} — ${booking.clientName}`,
    dates,
    details,
    location: booking.pickupAddress,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function getOutlookCalendarUrl(booking: Booking): string {
  const endTime = getBookingEndTime(booking);
  const startdt = `${booking.date}T${booking.pickupTime}:00`;
  const enddt = `${booking.date}T${endTime}:00`;
  const service = SERVICE_TYPES[booking.serviceType].label;
  const body = [
    `Client : ${booking.clientName} (${booking.clientPhone})`,
    `Départ : ${booking.pickupAddress}`,
    `Destination : ${booking.destination}`,
    `Tarif prévu : ${formatCurrency(booking.price)}`,
    booking.notes ? `Notes : ${booking.notes}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const params = new URLSearchParams({
    path: '/calendar/action/compose',
    rru: 'addevent',
    subject: `${service} — ${booking.clientName}`,
    startdt,
    enddt,
    body,
    location: booking.pickupAddress,
  });
  return `https://outlook.live.com/calendar/0/deeplink/compose?${params.toString()}`;
}

export function exportBookingsCSV(bookings: Booking[]): void {
  const headers = [
    'Date',
    'Heure',
    'Fin estimée',
    'Durée (min)',
    'Battement (min)',
    'Client',
    'Téléphone',
    'Prestation',
    'Départ',
    'Destination',
    'Tarif (€)',
    'Statut',
    'Notes',
  ];

  const escapeCSV = (val: string | number) => {
    const str = String(val ?? '').replace(/"/g, '""');
    return `"${str}"`;
  };

  const rows = sortBookings(bookings).map((b) =>
    [
      b.date,
      b.pickupTime,
      getBookingEndTime(b),
      b.durationMinutes,
      b.bufferMinutes,
      b.clientName,
      b.clientPhone,
      SERVICE_TYPES[b.serviceType].label,
      b.pickupAddress,
      b.destination,
      b.price.toFixed(2),
      BOOKING_STATUSES[b.status].label,
      b.notes,
    ]
      .map(escapeCSV)
      .join(';')
  );

  const csv = '\uFEFF' + [headers.map(escapeCSV).join(';'), ...rows].join('\r\n');
  const blob = new Blob([csv], {type: 'text/csv;charset=utf-8'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `vtc-planning-courses-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportPlanningPDF(
  bookings: Booking[],
  driver: DriverProfile,
  subtitle = 'Planning des réservations'
): void {
  const doc = new jsPDF({orientation: 'landscape', unit: 'mm', format: 'a4'});
  const sorted = sortBookings(bookings);
  const active = sorted.filter((b) => b.status !== BookingStatus.CANCELLED);
  const totalRevenue = active.reduce((sum, b) => sum + (b.price || 0), 0);
  const completedRevenue = sorted
    .filter((b) => b.status === BookingStatus.COMPLETED)
    .reduce((sum, b) => sum + (b.price || 0), 0);

  // Header band
  doc.setFillColor(11, 25, 56); // Deep navy matching VTC-PLANNING logo
  doc.rect(0, 0, 297, 26, 'F');
  doc.setFillColor(6, 182, 212); // Subtle cyan accent line from logo
  doc.rect(0, 26, 297, 1.2, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text('VTC-PLANNING', 14, 12);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(203, 213, 225);
  doc.text(subtitle, 14, 19);

  // Driver info on right side of header
  const rightX = 283;
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  const driverTitle = driver.businessName && driver.businessName !== 'VTC-PLANNING'
    ? driver.businessName
    : driver.name || 'Chauffeur VTC';
  doc.text(driverTitle, rightX, 11, {align: 'right'});

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(203, 213, 225);
  const contactLine = [driver.name && driverTitle !== driver.name ? driver.name : '', driver.phone, driver.vehicle]
    .filter(Boolean)
    .join('  ·  ');
  doc.text(contactLine || 'barbeiroorganizado.online', rightX, 17, {align: 'right'});
  doc.text(`Édité le ${new Date().toLocaleDateString('fr-FR')}`, rightX, 22, {align: 'right'});

  // Summary strip
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(
    `Courses actives : ${active.length}    ·    CA prévu : ${totalRevenue.toFixed(2).replace('.', ',')} €    ·    Terminé : ${completedRevenue.toFixed(2).replace('.', ',')} €`,
    14,
    36
  );

  const tableRows = sorted.map((b) => [
    formatDateShortFR(b.date),
    `${b.pickupTime} – ${getBookingEndTime(b)}\n(${formatDuration(b.durationMinutes)} + ${b.bufferMinutes}m)`,
    `${b.clientName}\n${b.clientPhone || '—'}`,
    SERVICE_TYPES[b.serviceType].shortLabel,
    `D : ${b.pickupAddress}\nA : ${b.destination}`,
    `${b.price.toFixed(2).replace('.', ',')} €`,
    BOOKING_STATUSES[b.status].label,
    b.notes || '—',
  ]);

  autoTable(doc, {
    startY: 42,
    head: [['Date', 'Horaire', 'Client', 'Type', 'Itinéraire', 'Tarif', 'Statut', 'Notes']],
    body: tableRows.length > 0 ? tableRows : [['—', '—', 'Aucune course sur cette période', '—', '—', '—', '—', '—']],
    theme: 'grid',
    styles: {
      fontSize: 8,
      cellPadding: 2.8,
      textColor: [15, 23, 42],
      lineColor: [226, 232, 240],
      lineWidth: 0.2,
      valign: 'middle',
    },
    headStyles: {
      fillColor: [241, 245, 249],
      textColor: [15, 23, 42],
      fontStyle: 'bold',
      fontSize: 8,
    },
    columnStyles: {
      0: {cellWidth: 23},
      1: {cellWidth: 28},
      2: {cellWidth: 34},
      3: {cellWidth: 22},
      4: {cellWidth: 74},
      5: {cellWidth: 20, halign: 'right'},
      6: {cellWidth: 20},
      7: {cellWidth: 48},
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    margin: {left: 14, right: 14, bottom: 14},
    didDrawPage: (data) => {
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text(
        `VTC-PLANNING · Application locale autonome · Page ${data.pageNumber}`,
        14,
        203
      );
    },
  });

  const stamp = new Date().toISOString().slice(0, 10);
  doc.save(`vtc-planning-${stamp}.pdf`);
}
