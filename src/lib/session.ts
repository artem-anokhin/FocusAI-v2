/** In-memory guest session: the app works without consent, nothing touches the disk.
 *  Lost on reload — which is correct, since nothing was ever saved. */
let guest = false;
export const setGuest = (v: boolean) => {
  guest = v;
};
export const isGuest = () => guest;
