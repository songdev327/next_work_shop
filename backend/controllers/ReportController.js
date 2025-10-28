const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const dayjs = require('dayjs');

module.exports = {
  sumPerDayInYearAndMonth: async (req, res) => {
    try {
      const { year, month, shopId } = req.body;
      if (!shopId) return res.status(400).json({ error: 'shopId is required' });

      const sumPerDay = [];
      const startDate = dayjs(`${year}-${month}-01`);
      const endDate = startDate.endOf('month');

      for (let d = startDate.date(); d <= endDate.date(); d++) {
        const from = startDate.date(d).startOf('day').toDate();
        const to   = startDate.date(d).add(1, 'day').startOf('day').toDate();

        const billSales = await prisma.billSale.findMany({
          where: {
            shopId: Number(shopId),
            status: 'use',
            createdDate: { gte: from, lt: to }
          },
          include: { BillSaleDetails: true }
        });

        let sum = 0;
        for (const bill of billSales) {
          for (const ds of bill.BillSaleDetails) {
            sum += (ds.price ?? 0) + (ds.moneyAdded ?? 0);
          }
        }

        sumPerDay.push({ date: dayjs(from).format('YYYY-MM-DD'), amount: sum });
      }

      res.json({ results: sumPerDay });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  },

  sumPerMonthInYear: async (req, res) => {
    try {
      const { year, shopId } = req.body;
      if (!shopId) return res.status(400).json({ error: 'shopId is required' });

      const sumPerMonth = [];
      for (let m = 1; m <= 12; m++) {
        const s = dayjs(`${year}-${m}-01`).startOf('month').toDate();
        const e = dayjs(s).add(1, 'month').startOf('month').toDate();

        const billSales = await prisma.billSale.findMany({
          where: {
            shopId: Number(shopId),
            status: 'use',
            createdDate: { gte: s, lt: e }
          },
          include: { BillSaleDetails: true }
        });

        let sum = 0;
        for (const bill of billSales) {
          for (const ds of bill.BillSaleDetails) {
            sum += (ds.price ?? 0) + (ds.moneyAdded ?? 0);
          }
        }

        sumPerMonth.push({ month: dayjs(s).format('MM'), amount: sum });
      }

      res.json({ results: sumPerMonth });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
};
