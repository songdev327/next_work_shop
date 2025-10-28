const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient();

// ========= เพิ่มไว้บนสุดของไฟล์ =========
const pdfkit = require('pdfkit');
const fs = require('fs');
const path = require('path');
const dayjs = require('dayjs');

// helper: สร้าง PDF แล้ว "รอให้เขียนเสร็จ" ก่อนคืน path
const buildPdfAndReturnPath = async (type, draw) => {
    const paperWidth = 80;
    const padding = 3;

    await fs.promises.mkdir('uploads', { recursive: true });

    const fileName = path.join('uploads', `${type}-${dayjs().format('YYYYMMDDHHmmss')}.pdf`);
    const doc = new pdfkit({
        size: [paperWidth, 200],
        margins: { top: 3, bottom: 3, left: 3, right: 3 },
    });
    const stream = fs.createWriteStream(fileName);

    doc.pipe(stream);

    // ให้ callback เป็นคนวาดเนื้อหา PDF
    await draw(doc, { paperWidth, padding });

    doc.end();

    // รอให้ stream เขียนไฟล์เสร็จจริง ๆ
    await new Promise((resolve, reject) => {
        stream.on('finish', resolve);
        stream.on('error', reject);
    });

    return fileName;
};

module.exports = {
    create: async (req, res) => {
        try {
            const { userId, tableNo, foodId, shopId } = req.body;

            const rowSaleTemp = await prisma.saleTemp.findFirst({
                where: { userId, tableNo, foodId, shopId },
                include: { SaleTempDetails: true },
            });

            if (!rowSaleTemp) {
                // สร้าง SaleTemp 1 แถว
                const newSale = await prisma.saleTemp.create({
                    data: { userId, tableNo, foodId, shopId, qty: 1 },
                });
                // ✅ สร้าง SaleTempDetail ให้ด้วย 1 แถว
                await prisma.saleTempDetail.create({
                    data: { saleTempId: newSale.id, foodId, shopId },
                });
            } else {
                if (rowSaleTemp.SaleTempDetails.length > 0) {
                    // มี detail อยู่แล้ว ⇒ เพิ่มทั้ง qty และ detail ให้สัมพันธ์กัน 1 ต่อ 1
                    await prisma.saleTemp.update({
                        where: { id: rowSaleTemp.id },
                        data: { qty: rowSaleTemp.qty + 1 },
                    });
                    await prisma.saleTempDetail.create({
                        data: { saleTempId: rowSaleTemp.id, foodId, shopId },
                    });
                } else {
                    // ยังไม่มี detail ⇒ เพิ่ม qty อย่างเดียว (ตาม logic เดิม)
                    await prisma.saleTemp.update({
                        where: { id: rowSaleTemp.id },
                        data: { qty: rowSaleTemp.qty + 1 },
                    });
                }
            }

            return res.send({ message: 'success' });
        } catch (e) {
            return res.status(500).send({ error: e.message });
        }
    },


    list: async (req, res) => {
        try {
            const shopId = Number(req.query.shopId);
            if (!Number.isInteger(shopId) || shopId <= 0) {
                return res.status(400).send({ error: 'shopId query param is required and must be a positive integer' });
            }

            const saleTemps = await prisma.saleTemp.findMany({
                where: { shopId },
                include: {
                    SaleTempDetails: { include: { Food: true, Taste: true, FoodSize: true } },
                    Food: true,
                },
                orderBy: { id: 'desc' },
            });

            return res.send({ results: saleTemps });
        } catch (e) {
            return res.status(500).send({ error: e.message });
        }
    },

    remove: async (req, res) => {
        try {
            const saleTempId = parseInt(req.params.id);

            await prisma.saleTempDetail.deleteMany({
                where: {
                    saleTempId: saleTempId
                }
            })

            await prisma.saleTemp.delete({
                where: {
                    id: saleTempId
                }
            })

            return res.send({ message: 'success' })
        } catch (e) {
            return res.status(500).send({ error: e.message })
        }
    },

    removeAll: async (req, res) => {
        try {
            const { userId, tableNo, shopId } = req.body;
            if (!Number.isInteger(shopId) || shopId <= 0) {
                return res.status(400).send({ error: 'shopId is required' });
            }

            const saleTemp = await prisma.saleTemp.findMany({ where: { userId, tableNo, shopId } });
            for (const item of saleTemp) {
                await prisma.saleTempDetail.deleteMany({ where: { saleTempId: item.id } });
            }
            await prisma.saleTemp.deleteMany({ where: { userId, tableNo, shopId } });

            return res.send({ message: 'success' }); // ✅ ใส่กลับมา
        } catch (e) {
            return res.status(500).send({ error: e.message });
        }
    },

    createSaleTempDetail: async (req, res) => {
        try {
            const saleTempId = req.body.saleTempId;
            const saleTemp = await prisma.saleTemp.findUnique({ where: { id: saleTempId } });
            if (!saleTemp) throw new Error('SaleTemp not found');

            await prisma.saleTempDetail.create({
                data: { saleTempId, foodId: saleTemp.foodId, shopId: saleTemp.shopId },
            });

            const count = await prisma.saleTempDetail.count({ where: { saleTempId } });
            await prisma.saleTemp.update({ where: { id: saleTempId }, data: { qty: count } });

            return res.send({ message: 'success' }); // ✅ ใส่กลับมา
        } catch (e) {
            return res.status(500).send({ error: e.message });
        }
    },

    updateQty: async (req, res) => {
        try {
            await prisma.saleTemp.update({
                where: {
                    id: req.body.id
                },
                data: {
                    qty: req.body.qty
                }
            })

            return res.send({ message: 'success' })
        } catch (e) {
            return res.status(500).send({ error: e.message })
        }
    },
    generateSaleTempDetail: async (req, res) => {
        try {
            const saleTemp = await prisma.saleTemp.findFirst({
                where: {
                    id: req.body.saleTempId
                },
                include: {
                    SaleTempDetails: true
                }
            })

            if (!saleTemp) throw new Error('SaleTemp not found');

            // if saleTempDetails is empty then generate saleTempDetail
            if (saleTemp.SaleTempDetails.length === 0) {
                for (let i = 0; i < saleTemp.qty; i++) {
                    await prisma.saleTempDetail.create({
                        data: {
                            saleTempId: saleTemp.id,
                            foodId: saleTemp.foodId,
                            shopId: saleTemp.shopId, // ✅ เพิ่ม
                        }
                    })
                }
            }

            return res.send({ message: 'success' })
        } catch (e) {
            return res.status(500).send({ error: e.message })
        }
    },
    info: async (req, res) => {
        try {
            const saleTemp = await prisma.saleTemp.findFirst({
                where: {
                    id: parseInt(req.params.id)
                },
                include: {
                    Food: {
                        include: {
                            FoodType: {
                                include: {
                                    Tastes: {
                                        where: {
                                            status: 'use'
                                        }
                                    },
                                    FoodSizes: {
                                        where: {
                                            status: 'use'
                                        },
                                        orderBy: {
                                            moneyAdded: 'asc'
                                        }
                                    }
                                }
                            }
                        }
                    },
                    SaleTempDetails: {
                        include: {
                            Food: true,
                            FoodSize: true,
                        },
                        orderBy: {
                            id: 'asc'
                        }
                    }
                }
            })

            return res.send({ results: saleTemp })
        } catch (e) {
            return res.status(500).send({ error: e.message })
        }
    },
    selectTaste: async (req, res) => {
        try {
            await prisma.saleTempDetail.update({
                where: {
                    id: req.body.saleTempDetailId
                },
                data: {
                    tasteId: req.body.tasteId
                }
            })

            return res.send({ message: 'success' })
        } catch (e) {
            return res.status(500).send({ error: e.message })
        }
    },
    unselectTaste: async (req, res) => {
        try {
            await prisma.saleTempDetail.update({
                where: {
                    id: req.body.saleTempDetailId
                },
                data: {
                    tasteId: null
                }
            })

            return res.send({ message: 'success' })
        } catch (e) {
            return res.status(500).send({ error: e.message })
        }
    },
    selectSize: async (req, res) => {
        try {
            await prisma.saleTempDetail.update({
                where: {
                    id: req.body.saleTempDetailId
                },
                data: {
                    foodSizeId: req.body.sizeId
                }
            })

            return res.send({ message: 'success' })
        } catch (e) {
            return res.status(500).send({ error: e.message })
        }
    },
    unselectSize: async (req, res) => {
        try {
            await prisma.saleTempDetail.update({
                where: {
                    id: req.body.saleTempDetailId
                },
                data: {
                    foodSizeId: null
                }
            })

            return res.send({ message: 'success' })
        } catch (e) {
            return res.status(500).send({ error: e.message })
        }
    },

    removeSaleTempDetail: async (req, res) => {
        try {
            const saleTempDetailId = req.body.saleTempDetailId;
            const saleTempDetail = await prisma.saleTempDetail.findFirst({
                where: {
                    id: saleTempDetailId
                }
            })

            await prisma.saleTempDetail.delete({
                where: {
                    id: saleTempDetailId
                }
            })

            const countSaleTempDetail = await prisma.saleTempDetail.count({
                where: {
                    saleTempId: saleTempDetail.saleTempId
                }
            })

            await prisma.saleTemp.update({
                where: {
                    id: saleTempDetail.saleTempId
                },
                data: {
                    qty: countSaleTempDetail
                }
            })

            return res.send({ message: 'success' })
        } catch (e) {
            return res.status(500).send({ error: e.message })
        }
    },

    printBillBeforePay: async (req, res) => {
        try {
            const { userId, tableNo, shopId } = req.body;

            const saleTemps = await prisma.saleTemp.findMany({
                where: { userId, tableNo, shopId },
                include: { Food: true, SaleTempDetails: true }
            });

            const shop = await prisma.shop.findUnique({
                where: { id: shopId },
                include: { Organizations: { orderBy: { id: 'desc' }, take: 1 } },
            });
            const organization = shop?.Organizations?.[0];
            if (!organization) throw new Error('ยังไม่ได้บันทึกข้อมูลบริษัทของร้านนี้');

            const fileName = await buildPdfAndReturnPath('bill', async (doc, { paperWidth, padding }) => {

                doc.font('Kanit/kanit-regular.ttf');


                // doc.fontSize(5).text('*** ใบแจ้งรายการ ***', 20, doc.y + 8);

                // const imageWidth = 20;
                // const positionX = (paperWidth / 2) - (imageWidth / 2);

                // // โลโก้ (กัน error ถ้าไฟล์ไม่มี)
                // try { doc.image('uploads/' + organization.logo, positionX, 5, { width: imageWidth, height: 20 }); } catch { }

                // ===== 1) วางโลโก้ไว้ด้านบนสุด =====
                const LOGO_W = 24;                 // กว้างโลโก้ (ปรับได้)
                const LOGO_H = 24;                 // สูงโลโก้ (ถ้าสี่เหลี่ยมจัตุรัสเท่ากับ LOGO_W)
                const TOP_Y = 5;                 // ระยะห่างจากขอบบน (ปรับได้)
                const logoX = (paperWidth - LOGO_W) / 2;

                try {
                    doc.image('uploads/' + organization.logo, logoX, TOP_Y, { width: LOGO_W, height: LOGO_H });
                } catch { }

                // เลื่อน cursor ลงมาต่ำกว่าโลโก้เล็กน้อย
                doc.y = TOP_Y + LOGO_H + 2;

                // ===== 2) หัวข้อใบเสร็จใต้โลโก้ =====
                doc.fontSize(6)
                    .text('*** ใบเสร็จรับเงิน ***', 0, doc.y, { align: 'center', width: paperWidth });


                doc.fontSize(8).text(organization.name, padding, doc.y);
                doc.fontSize(5);
                doc.text(organization.address);
                doc.text(`เบอร์โทร: ${organization.phone}`);
                doc.text(`เลขประจำตัวผู้เสียภาษี: ${organization.taxCode}`);
                doc.text(`โต๊ะ: ${tableNo}`, { align: 'center' });
                doc.text(`วันที่: ${dayjs().format('DD/MM/YYYY HH:mm:ss')}`, { align: 'center' });
                doc.text('รายการอาหาร', { align: 'center' });
                doc.moveDown();

                const y = doc.y;
                doc.fontSize(3);
                doc.text('รายการ', padding, y);
                doc.text('ราคา', padding + 18, y, { align: 'right', width: 20 });
                doc.text('จำนวน', padding + 36, y, { align: 'right', width: 20 });
                doc.text('รวม', padding + 55, y, { align: 'right' });

                doc.lineWidth(0.1);
                doc.moveTo(padding, y + 4).lineTo(paperWidth - padding, y + 4).stroke();

                let sumAmount = 0;
                saleTemps.forEach(item => {
                    const rowY = doc.y;
                    doc.text(item.Food.name, padding, rowY);
                    doc.text(item.Food.price, padding + 18, rowY, { align: 'right', width: 20 });
                    doc.text(item.qty, padding + 36, rowY, { align: 'right', width: 20 });
                    const total = item.Food.price * item.qty;
                    doc.text(total, padding + 55, rowY, { align: 'right' });
                    sumAmount += total;
                });

                doc.text(`รวม: ${sumAmount.toLocaleString('th-TH')} บาท`, { align: 'right' });
            });

            return res.send({ message: 'success', fileName });
        } catch (e) {
            return res.status(500).send({ error: e.message });
        }
    },

    endSale: async (req, res) => {
        try {
            const { userId, shopId, tableNo } = req.body;
            const saleTemps = await prisma.saleTemp.findMany({
                where: { userId, shopId, tableNo },
                include: {
                    SaleTempDetails: { include: { Food: true, FoodSize: true } },
                    Food: true,
                },
            });


            const billSale = await prisma.billSale.create({
                data: { ...req.body, shopId },
            });


            for (const item of saleTemps) {
                if (item.SaleTempDetails.length > 0) {
                    for (const detail of item.SaleTempDetails) {
                        await prisma.billSaleDetail.create({
                            data: {
                                billSaleId: billSale.id,
                                foodId: detail.foodId,
                                price: detail.Food.price,
                                moneyAdded: detail.FoodSize?.moneyAdded,
                                tasteId: detail.tasteId,
                                foodSizeId: detail.foodSizeId,
                            },
                        });
                    }
                } else {
                    for (let j = 0; j < item.qty; j++) {
                        await prisma.billSaleDetail.create({
                            data: {
                                billSaleId: billSale.id,
                                foodId: item.foodId,
                                price: item.Food.price,
                            },
                        });
                    }
                }
            }


            for (const item of saleTemps) {
                await prisma.saleTempDetail.deleteMany({ where: { saleTempId: item.id } });
            }


            await prisma.saleTemp.deleteMany({ where: { userId, tableNo, shopId } });


            return res.send({ message: 'success' });
        } catch (e) {
            return res.status(500).send({ error: e.message });
        }
    },

    printBillAfterPay: async (req, res) => {
        try {
            const { userId, tableNo, shopId } = req.body;

            const billSale = await prisma.billSale.findFirst({
                where: { userId, tableNo, shopId, status: 'use' },
                orderBy: { id: 'desc' },
                include: {
                    BillSaleDetails: { include: { Food: true, FoodSize: true } },
                    User: true,
                    Shop: { include: { Organizations: { orderBy: { id: 'desc' }, take: 1 } } }
                }
            });

            if (!billSale) throw new Error('ไม่พบข้อมูลใบเสร็จ');
            const organization = billSale.Shop?.Organizations?.[0];
            if (!organization) throw new Error('ยังไม่ได้บันทึกข้อมูลบริษัทของร้านนี้');

            const details = billSale.BillSaleDetails;

            const fileName = await buildPdfAndReturnPath('invoice', async (doc, { paperWidth, padding }) => {

                doc.font('Kanit/kanit-regular.ttf');


                // doc.fontSize(6).text('*** ใบเสร็จรับเงิน ***', 20, doc.y + 8);

                // const imageWidth = 20;
                // const positionX = (paperWidth / 2) - (imageWidth / 2);

                // try { doc.image('uploads/' + organization.logo, positionX, 5, { width: imageWidth, height: 20 }); } catch { }


                // ===== 1) วางโลโก้ไว้ด้านบนสุด =====
                const LOGO_W = 24;                 // กว้างโลโก้ (ปรับได้)
                const LOGO_H = 24;                 // สูงโลโก้ (ถ้าสี่เหลี่ยมจัตุรัสเท่ากับ LOGO_W)
                const TOP_Y = 5;                 // ระยะห่างจากขอบบน (ปรับได้)
                const logoX = (paperWidth - LOGO_W) / 2;

                try {
                    doc.image('uploads/' + organization.logo, logoX, TOP_Y, { width: LOGO_W, height: LOGO_H });
                } catch { }

                // เลื่อน cursor ลงมาต่ำกว่าโลโก้เล็กน้อย
                doc.y = TOP_Y + LOGO_H + 2;

                // ===== 2) หัวข้อใบเสร็จใต้โลโก้ =====
                doc.fontSize(6)
                    .text('*** ใบเสร็จรับเงิน ***', 0, doc.y, { align: 'center', width: paperWidth });



                doc.fontSize(8).text(organization.name, padding, doc.y);
                doc.fontSize(5);
                doc.text(organization.address);
                doc.text(`เบอร์โทร: ${organization.phone}`);
                doc.text(`เลขประจำตัวผู้เสียภาษี: ${organization.taxCode}`);
                doc.text(`โต๊ะ: ${tableNo}`, { align: 'center' });
                doc.text(`วันที่: ${dayjs().format('DD/MM/YYYY HH:mm:ss')}`, { align: 'center' });
                doc.text('รายการอาหาร', { align: 'center' });
                doc.moveDown();

                const y = doc.y;
                doc.fontSize(3);
                doc.text('รายการ', padding, y);
                doc.text('ราคา', padding + 18, y, { align: 'right', width: 20 });
                doc.text('จำนวน', padding + 36, y, { align: 'right', width: 20 });
                doc.text('รวม', padding + 55, y, { align: 'right' });

                doc.lineWidth(0.1);
                doc.moveTo(padding, y + 4).lineTo(paperWidth - padding, y + 4).stroke();

                let sumAmount = 0;
                details.forEach(item => {
                    const rowY = doc.y;

                    let name = item.Food.name;
                    if (item.foodSizeId && item.FoodSize) {
                        name += ` (${item.FoodSize.name}) +${item.FoodSize.moneyAdded}`;
                    }

                    doc.text(name, padding, rowY);
                    doc.text(item.Food.price, padding + 18, rowY, { align: 'right', width: 20 });
                    doc.text(1, padding + 36, rowY, { align: 'right', width: 20 });

                    const total = item.Food.price + (item.moneyAdded ?? 0);
                    doc.text(total, padding + 55, rowY, { align: 'right' });
                    sumAmount += total;
                });

                doc.text(`รวม: ${sumAmount.toLocaleString('th-TH')} บาท`, padding, doc.y, { align: 'right', width: paperWidth - padding * 2 });
                doc.text(`รับเงิน: ${billSale.inputMoney.toLocaleString('th-TH')} บาท`, padding, doc.y, { align: 'right', width: paperWidth - padding * 2 });
                doc.text(`เงินทอน: ${billSale.returnMoney.toLocaleString('th-TH')} บาท`, padding, doc.y, { align: 'right', width: paperWidth - padding * 2 });
            });

            return res.send({ message: 'success', fileName });
        } catch (e) {
            return res.status(500).send({ error: e.message });
        }
    },


}