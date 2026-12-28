// Article titles and their addresses. The network worker reads them too, so this file imports nothing.
// Wikipedia titles start with a capital letter and use spaces. Addresses use underscores.
export const titleFromPath = (path: string) => {
  const title = path.replace(/_/g, ' ').trim();
  return title.charAt(0).toUpperCase() + title.slice(1);
};
export const pathForTitle = (title: string) => encodeURIComponent(title.replace(/ /g, '_'));
