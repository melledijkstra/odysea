import {
  clearDB,
  deleteInDB,
  getAllItems,
  storeInDB,
  updateInDB,
  type OdyseaExtensionDB,
} from '@/db'
import type { IRepositoryAdapter, Insertable } from '@melledijkstra/storage'
import type { StoreNames, StoreValue } from 'idb'

export interface IndexedDBRepositoryOptions {
  /** Automatically populate `createdAt` on add and `updatedAt` on add/update. */
  timestamps?: boolean
}

export class IndexedDBRepository<
  K extends StoreNames<OdyseaExtensionDB>,
> implements IRepositoryAdapter<StoreValue<OdyseaExtensionDB, K>> {
  private readonly storeName: K
  private readonly timestamps: boolean

  constructor(storeName: K, options: IndexedDBRepositoryOptions = {}) {
    this.storeName = storeName
    this.timestamps = options.timestamps ?? false
  }

  async getAll(): Promise<StoreValue<OdyseaExtensionDB, K>[]> {
    return await getAllItems(this.storeName)
  }

  async add(
    item: Insertable<StoreValue<OdyseaExtensionDB, K>>
  ): Promise<StoreValue<OdyseaExtensionDB, K>> {
    const now = new Date()
    const itemToStore = (
      this.timestamps
        ? {
            ...item,
            createdAt: now,
            updatedAt: now,
          }
        : { ...item }
    ) as StoreValue<OdyseaExtensionDB, K>

    const id = await storeInDB(this.storeName, itemToStore)
    itemToStore.id = id
    return itemToStore
  }

  async update(item: StoreValue<OdyseaExtensionDB, K>): Promise<void> {
    const itemToUpdate = (
      this.timestamps
        ? {
            ...item,
            updatedAt: new Date(),
          }
        : item
    ) as StoreValue<OdyseaExtensionDB, K>

    await updateInDB(this.storeName, itemToUpdate)
  }

  async delete(id: number): Promise<void> {
    await deleteInDB(this.storeName, id)
  }

  async clear(): Promise<void> {
    await clearDB(this.storeName)
  }

  async replaceAll(items: StoreValue<OdyseaExtensionDB, K>[]): Promise<void> {
    await this.clear()
    await Promise.all(items.map((item) => updateInDB(this.storeName, item)))
  }
}
