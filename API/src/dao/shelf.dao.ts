import db from "../models/index.cjs";

const { UserBookShelf } = db;

export const shelfDao = {
  findAllByUser: (userId: number | bigint) =>
    UserBookShelf.findAll({ where: { userId }, raw: true }),

  findByUserBook: (userId: number | bigint, bookId: number | bigint) =>
    UserBookShelf.findOne({ where: { userId, bookId } }),

  upsert: async (
    userId: number | bigint,
    bookId: number | bigint,
    data: { readingStatus?: number | null; rating?: number | null }
  ) => {
    const row = await UserBookShelf.findOne({ where: { userId, bookId } });
    if (row) {
      await row.update(data as any);
      return row;
    }
    return UserBookShelf.create({ userId, bookId, ...data } as any);
  },

  remove: (userId: number | bigint, bookId: number | bigint) =>
    UserBookShelf.destroy({ where: { userId, bookId } }),

  removeByBook: (bookId: number | bigint) =>
    UserBookShelf.destroy({ where: { bookId } }),
};
