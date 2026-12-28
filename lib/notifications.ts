/** Утасны дэлгэц дээр үлдсэн, tag нь ингэж эхэлсэн мэдэгдлүүдийг хаана — апп дээрээс аль хэдийн үзсэн, хариулсан */
export function closeNotifications(tag: string) {
  navigator.serviceWorker
    ?.getRegistration()
    .then((reg) => reg?.getNotifications())
    .then((list) => list?.forEach((n) => n.tag.startsWith(tag) && n.close()))
    .catch(() => {});
}
