const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

/** "10.38" / "17 Des, 18.00" in the device's local timezone. */
export function clock(iso: string, withDate = false) {
  const d = new Date(iso);
  const hm = `${String(d.getHours()).padStart(2, '0')}.${String(d.getMinutes()).padStart(2, '0')}`;
  return withDate ? `${d.getDate()} ${BULAN[d.getMonth()]}, ${hm}` : hm;
}
