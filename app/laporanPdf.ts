import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'

type BarisLaporan = {
  category: string
  status: string
  tahun?: number
  tenant?: string
  nama_barang?: string
  komputer?: string
  merek?: string
  type_barang?: string
  spesifikasi?: string
  serial_number?: string
  lokasi?: string
  keterangan?: string
}

type Filter = { kategori: string; status: string; pencarian: string; daftarKategori: string[] }

export function cetakLaporanPdf(items: BarisLaporan[], filter: Filter) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })
  const lebar = doc.internal.pageSize.getWidth()
  const tinggi = doc.internal.pageSize.getHeight()
  const tengah = lebar / 2
  const tanggal = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })

  // Kop surat
  doc.setFont('times', 'bold').setFontSize(14)
  doc.text('PEMERINTAH KOTA BANDUNG', tengah, 14, { align: 'center' })
  doc.setFontSize(13)
  doc.text('DINAS PENANAMAN MODAL DAN PELAYANAN TERPADU SATU PINTU', tengah, 20, { align: 'center' })
  doc.setLineWidth(0.8).line(14, 24, lebar - 14, 24)
  doc.setLineWidth(0.2).line(14, 25.2, lebar - 14, 25.2)

  // Judul dan keterangan laporan
  doc.setFontSize(12).text('LAPORAN INVENTARIS ASET', tengah, 33, { align: 'center' })
  doc.setFont('times', 'normal').setFontSize(10)
  doc.text(`Kategori: ${filter.kategori}`, 14, 41)
  doc.text(`Status: ${filter.status}`, 14, 46)
  doc.text(`Jumlah: ${items.length} unit`, 14, 51)
  doc.text(`Tanggal cetak: ${tanggal}`, lebar - 14, 41, { align: 'right' })
  if (filter.pencarian.trim()) {
    doc.text(`Pencarian: ${filter.pencarian.trim()}`, lebar - 14, 46, { align: 'right' })
  }

  // Satu tabel untuk tiap kategori, urutannya sama dengan menu samping
  const kategori = [...new Set([...filter.daftarKategori, ...items.map(i => i.category)])]
  let posisi = 59
  for (const nama of kategori) {
    const isi = items.filter(i => i.category === nama)
    if (isi.length === 0) continue
    if (posisi > tinggi - 45) {
      doc.addPage()
      posisi = 18
    }
    doc.setFont('times', 'bold').setFontSize(11)
    doc.text(`${nama} (${isi.length} unit)`, 14, posisi)
    autoTable(doc, {
      startY: posisi + 3,
      margin: { left: 14, right: 14, bottom: 16 },
      theme: 'grid',
      head: [['No', 'Nama Barang', 'Merek / Tipe', 'Spesifikasi', 'Serial Number', 'Lokasi / Tenant', 'Tahun', 'Status', 'Keterangan']],
      body: isi.map((i, n) => [
        n + 1,
        i.nama_barang || i.komputer || '-',
        [i.merek, i.type_barang].filter(Boolean).join(' / ') || '-',
        i.spesifikasi || '-',
        i.serial_number || '-',
        [i.lokasi, i.tenant].filter(Boolean).join(' / ') || '-',
        i.tahun ?? '-',
        i.status === 'Barang Baru Masuk' ? 'Baru' : 'Lama',
        i.keterangan || '-',
      ]),
      styles: { font: 'times', fontSize: 8.5, cellPadding: 1.8, overflow: 'linebreak', valign: 'top', textColor: 0, lineColor: 80, lineWidth: 0.15 },
      headStyles: { fillColor: [220, 225, 232], fontStyle: 'bold', halign: 'center', valign: 'middle' },
      columnStyles: {
        0: { cellWidth: 10, halign: 'center' },
        1: { cellWidth: 36 },
        2: { cellWidth: 34 },
        3: { cellWidth: 52 },
        4: { cellWidth: 34 },
        5: { cellWidth: 34 },
        6: { cellWidth: 13, halign: 'center' },
        7: { cellWidth: 14, halign: 'center' },
      },
    })
    posisi = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 9
  }

  // Tanda tangan
  let y = posisi + 1
  if (y + 32 > tinggi - 12) {
    doc.addPage()
    y = 20
  }
  const x = lebar - 65
  doc.setFont('times', 'normal').setFontSize(10)
  doc.text(`Bandung, ${tanggal}`, x, y, { align: 'center' })
  doc.text('Mengetahui,', x, y + 5, { align: 'center' })
  doc.text('(........................................)', x, y + 30, { align: 'center' })

  // Nomor halaman
  const total = doc.getNumberOfPages()
  for (let h = 1; h <= total; h++) {
    doc.setPage(h)
    doc.setFontSize(8).text(`Halaman ${h} dari ${total}`, lebar - 14, tinggi - 8, { align: 'right' })
  }

  const namaFile = filter.kategori.replace(/[^a-z0-9]+/gi, '-')
  doc.save(`Laporan-Inventaris-${namaFile}-${new Date().toLocaleDateString('en-CA')}.pdf`)
}
