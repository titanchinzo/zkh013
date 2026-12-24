/** Утасны дэлгэц дээр үлдсэн, энэ tag-тай мэдэгдлийг хаана — апп дээрээс аль хэдийн үзсэн, хариулсан */
export function closeNotifications(tag: string) {
  navigator.serviceWorker
    ?.getRegistration()
    .then((reg) => reg?.getNotifications({ tag }))
    .then((list) => list?.forEach((n) => n.close()))
    .catch(() => {});
}
