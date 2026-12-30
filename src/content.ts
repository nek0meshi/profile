import {
  type CollectionEntry,
  type CollectionKey,
  getCollection,
} from 'astro:content'

// YAML に書いた順（order）に並べて、data だけを返す
export const getOrderedData = async <C extends CollectionKey>(
  collection: C,
): Promise<CollectionEntry<C>['data'][]> => {
  const entries: CollectionEntry<C>[] = await getCollection(collection)

  return entries
    .sort((a, b) => a.data.order - b.data.order)
    .map((entry) => entry.data)
}
