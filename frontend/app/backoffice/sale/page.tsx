'use client'

import { useEffect, useState, useRef } from "react"
import config from "@/app/config";
import axios from "axios";
import Swal from "sweetalert2";
import MyModal from "../components/MyModal";

// ✅ สร้าง Type Interface สำหรับข้อมูลที่ใช้ในหน้านี้ทั้งหมด

interface Taste {
    id: number;
    name: string;
}

interface Size {
    id: number;
    name: string;
    moneyAdded: number;
}

interface Food {
    id: number;
    name: string;
    img: string;
    price: number;
    foodType: string;
}

interface FoodType {
    id: number;
    name: string;
    Tastes: Taste[];
    FoodSizes: Size[];
}

interface SaleTempDetail {
    id: number;
    saleTempId: number;
    tasteId?: number | null;
    foodSizeId?: number | null;
    Food: Food;
    FoodSize?: Size | null;
}

interface SaleTemp {
    id: number;
    qty: number;
    Food: Food;
    SaleTempDetails: SaleTempDetail[];
}

const SHOP_KEY = 'shopId';

export default function Page() {
    const [table, setTable] = useState<number>(1);
    const [foods, setFoods] = useState<Food[]>([]);
    const [saleTemps, setSaleTemps] = useState<SaleTemp[]>([]);
    const [amount, setAmount] = useState<number>(0);
    const [amountAdded, setAmountAdded] = useState<number>(0);
    const [tastes, setTastes] = useState<Taste[]>([]);
    const [sizes, setSizes] = useState<Size[]>([]);
    const [saleTempDetails, setSaleTempDetails] = useState<SaleTempDetail[]>([]);
    const [saleTempId, setSaleTempId] = useState<number>(0);
    const [payType, setPayType] = useState<string>('cash');
    const [inputMoney, setInputMoney] = useState<number>(0);
    const [billUrl, setBillUrl] = useState('');

    const [shopId, setShopId] = useState<number>(1); // ค่าเริ่มต้น
    const [shopName, setShopName] = useState<string>(''); // 👈 ชื่อร้าน
    const myRef = useRef<HTMLInputElement>(null);

    const getCurrentShopId = () =>
        Number(localStorage.getItem(SHOP_KEY)) || shopId || 1;


    // เพิ่ม type ให้ร้าน
    type Shop = { id: number; name: string };

    // ✅ ย้าย/ประกาศฟังก์ชันไว้เหนือ useEffect และใส่ type คืนค่า
    async function fetchShopName(sid: number) {
        try {
            const res = await axios.get<{ results: Shop[] }>(`${config.apiServer}/api/shop/list`);
            const list = res.data?.results ?? [];
            const found = list.find((s) => s.id === sid);
            if (found) {
                setShopName(found.name);
                localStorage.setItem('shopName', found.name);
            }
        } catch {
            // no-op
        }
    }

    useEffect(() => {
        const saved =
            Number(localStorage.getItem(SHOP_KEY)) ||
            Number(localStorage.getItem('next_shop_id')) ||
            1;

        const savedName = localStorage.getItem('shopName') || '';

        localStorage.setItem(SHOP_KEY, String(saved)); // บังคับใช้ key เดียว
        setShopId(saved);
        setShopName(savedName);

        // ✅ ใช้ตัวแปร saved ให้ถูกต้อง (เดิมพิมพ์เป็น savedId)
        if (!savedName) {
            fetchShopName(saved);
        }

        getFoods(saved);
        fetchDataSaleTemp(saved);
        myRef.current?.focus();

        // ถ้า ESLint เตือน dependency ของ useEffect และคุณตั้งใจให้รันครั้งเดียว:
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);





    const sumAmount = (saleTemps: SaleTemp[]) => {
        let sum = 0;
        saleTemps.forEach((item: SaleTemp) => {
            sum += item.Food.price * item.qty;
        });

        setAmount(sum);
    }

    const getFoods = async (id?: number) => {
        try {
            const sid = Number(id ?? getCurrentShopId());
            const res = await axios.get(`${config.apiServer}/api/food/list?shopId=${sid}`);
            setFoods(res.data.results);
        } catch (e) {
            Swal.fire({ title: 'error', text: (e as Error).message, icon: 'error' });
        }
    };

    const filterFoods = async (foodType: string) => {
        try {
            const sid = getCurrentShopId();
            const res = await axios.get(
                `${config.apiServer}/api/food/filter/${foodType}?shopId=${sid}`
            );
            setFoods(res.data.results);
        } catch (e) {
            Swal.fire({ title: 'error', text: (e as Error).message, icon: 'error' });
        }
    };

    const sale = async (foodId: number) => {
        try {
            const sid = getCurrentShopId();
            const payload = {
                tableNo: table,
                userId: Number(localStorage.getItem('next_user_id')),
                foodId,
                shopId: sid,
            };
            await axios.post(config.apiServer + '/api/saleTemp/create', payload);
            fetchDataSaleTemp(sid); // ✅ ส่ง sid ทุกครั้ง
        } catch (e) {
            Swal.fire({ title: 'error', text: (e as Error).message, icon: 'error' });
        }
    };

    // ใช้ id แบบ optional และ fallback เป็นค่าใน localStorage/State
    const fetchDataSaleTemp = async (id?: number) => {
        try {
            const sid = Number(id ?? getCurrentShopId());
            if (!Number.isInteger(sid) || sid <= 0) {
                throw new Error('ไม่พบรหัสร้าน (shopId)');
            }

            const res = await axios.get(
                `${config.apiServer}/api/saleTemp/list?shopId=${sid}`
            );
            setSaleTemps(res.data.results);

            const results: SaleTemp[] = res.data.results;
            let sum = 0;
            results.forEach((item) => (sum += sumMoneyAdded(item.SaleTempDetails)));
            sumAmount(results);
            setAmountAdded(sum);
        } catch (e) {
            Swal.fire({ title: 'error', text: (e as Error).message, icon: 'error' });
        }
    };

    const removeSaleTemp = async (id: number) => {
        try {
            const button = await Swal.fire({
                title: 'คุณต้องการลบรายการนี้ใช่หรือไม่?',
                icon: 'warning',
                showCancelButton: true,
                showConfirmButton: true
            });

            if (button.isConfirmed) {
                await axios.delete(config.apiServer + '/api/saleTemp/remove/' + id);
                fetchDataSaleTemp(getCurrentShopId()); // ✅
            }
        } catch (e) {
            Swal.fire({
                title: 'error',
                text: (e as Error).message,
                icon: 'error'
            })
        }
    }

    const removeAllSaleTemp = async () => {
        try {
            const button = await Swal.fire({
                title: 'คุณต้องการลบรายการนี้ใช่หรือไม่?',
                icon: 'warning',
                showCancelButton: true,
                showConfirmButton: true
            });

            if (button.isConfirmed) {
                const payload = {
                    tableNo: table,
                    userId: Number(localStorage.getItem('next_user_id')),
                    shopId: getCurrentShopId(), // ✅ ต้องส่งไปด้วย
                }

                await axios.delete(config.apiServer + '/api/saleTemp/removeAll', { data: payload });
                fetchDataSaleTemp(getCurrentShopId()); // ✅
            }
        } catch (e) {
            Swal.fire({
                title: 'error',
                text: (e as Error).message,
                icon: 'error'
            })
        }
    }

    const updateQty = async (id: number, qty: number) => {
        try {
            const payload = {
                qty: qty,
                id: id
            }

            await axios.put(config.apiServer + '/api/saleTemp/updateQty', payload);
            fetchDataSaleTemp(getCurrentShopId()); // ✅
        } catch (e) {
            Swal.fire({
                title: 'error',
                text: (e as Error).message,
                icon: 'error'
            })
        }
    }

    const openModalEdit = (item: SaleTemp) => {
        setSaleTempId(item.id);
        genereateSaleTempDetail(item.id);
    }

    const genereateSaleTempDetail = async (saleTempId: number) => {
        try {
            const payload = {
                saleTempId: saleTempId
            }

            await axios.post(config.apiServer + '/api/saleTemp/generateSaleTempDetail', payload);
            await fetchDataSaleTemp();
            fetchDataSaleTempInfo(saleTempId);
        } catch (e) {
            Swal.fire({
                title: 'error',
                text: (e as Error).message,
                icon: 'error'
            })
        }
    }

    const fetchDataSaleTempInfo = async (saleTempId: number) => {
        try {
            const res = await axios.get(config.apiServer + '/api/saleTemp/info/' + saleTempId);
            setSaleTempDetails(res.data.results.SaleTempDetails);
            setTastes(res.data.results.Food.FoodType?.Tastes || []);
            setSizes(res.data.results.Food.FoodType?.FoodSizes || []);
        } catch (e) {
            Swal.fire({
                title: 'error',
                text: (e as Error).message,
                icon: 'error'
            })
        }
    }

    const sumMoneyAdded = (saleTempDetails: SaleTempDetail[]) => {
        let sum = 0;

        for (let i = 0; i < saleTempDetails.length; i++) {
            const item = saleTempDetails[i];
            sum += item.FoodSize?.moneyAdded || 0;
        }

        return sum;
    }

    const selectTaste = async (tasteId: number, saleTempDetailId: number, saleTempId: number) => {
        try {
            const payload = {
                saleTempDetailId: saleTempDetailId,
                tasteId: tasteId
            }

            await axios.put(config.apiServer + '/api/saleTemp/selectTaste', payload);
            fetchDataSaleTempInfo(saleTempId);
        } catch (e) {
            Swal.fire({
                title: 'error',
                text: (e as Error).message,
                icon: 'error'
            })
        }
    }

    const unSelectTaste = async (saleTempDetailId: number, saleTempId: number) => {
        try {
            const payload = {
                saleTempDetailId: saleTempDetailId
            }

            await axios.put(config.apiServer + '/api/saleTemp/unSelectTaste', payload);
            fetchDataSaleTempInfo(saleTempId);
        } catch (e) {
            Swal.fire({
                title: 'error',
                text: (e as Error).message,
                icon: 'error'
            })
        }
    }

    const selectSize = async (sizeId: number, saleTempDetailId: number, saleTempId: number) => {
        try {
            const payload = {
                saleTempDetailId: saleTempDetailId,
                sizeId: sizeId
            }

            await axios.put(config.apiServer + '/api/saleTemp/selectSize', payload);
            await fetchDataSaleTempInfo(saleTempId);
            await fetchDataSaleTemp(getCurrentShopId()); // ✅
        } catch (e) {
            Swal.fire({
                title: 'error',
                text: (e as Error).message,
                icon: 'error'
            })
        }
    }

    const unSelectSize = async (saleTempDetailId: number, saleTempId: number) => {
        try {
            const payload = {
                saleTempDetailId: saleTempDetailId
            }

            await axios.put(config.apiServer + '/api/saleTemp/unSelectSize', payload);
            await fetchDataSaleTempInfo(saleTempId);
            await fetchDataSaleTemp(getCurrentShopId()); // ✅
        } catch (e) {
            Swal.fire({
                title: 'error',
                text: (e as Error).message,
                icon: 'error'
            })
        }
    }

    const createSaleTempDetail = async () => {
        try {
            const payload = {
                saleTempId: saleTempId
            }

            await axios.post(config.apiServer + '/api/saleTemp/createSaleTempDetail', payload);
            await fetchDataSaleTemp(getCurrentShopId()); // ✅
            await fetchDataSaleTempInfo(saleTempId);
        } catch (e) {
            Swal.fire({
                title: 'error',
                text: (e as Error).message,
                icon: 'error'
            })
        }
    }

    const removeSaleTempDetail = async (saleTempDetailId: number) => {
        try {
            const payload = {
                saleTempDetailId: saleTempDetailId
            }

            await axios.delete(config.apiServer + '/api/saleTemp/removeSaleTempDetail', { data: payload });
            await fetchDataSaleTemp(getCurrentShopId()); // ✅
            fetchDataSaleTempInfo(saleTempId);
        } catch (e) {
            Swal.fire({
                title: 'error',
                text: (e as Error).message,
                icon: 'error'
            })
        }
    }

    

    const printBillBeforePay = async () => {
        const sid = getCurrentShopId(); // ✅ ใช้ shopId เดียว
        if (!sid) {
            Swal.fire({ icon: 'error', text: 'ไม่พบรหัสร้าน (shopId)' });
            return;
        }

        try {
            const payload = {
                tableNo: table,
                userId: Number(localStorage.getItem('next_user_id')),
                shopId: sid,
            };

            const res = await axios.post(config.apiServer + '/api/saleTemp/printBillBeforePay', payload);
            setTimeout(() => {
                setBillUrl(res.data.fileName);
                document.getElementById('btnPrint')?.click();
            }, 500);
        } catch (e) {
            Swal.fire({ title: 'error', text: (e as Error).message, icon: 'error' });
        }
    };


    // แก้ไขให้ใช้ key ให้ตรงกัน: 'shopId'
    const endSale = async () => {
        try {
            const button = await Swal.fire({
                title: 'ยืนยันการจบการขาย',
                text: 'คุณต้องการจบการขายหรือไม่?',
                icon: 'question',
                showCancelButton: true,
                showConfirmButton: true,
            });

            if (button.isConfirmed) {
                const sid = getCurrentShopId();
                const payload = {
                    tableNo: table,
                    userId: Number(localStorage.getItem('next_user_id')),
                    shopId: sid, // ✅ เดียวกัน
                    payType: payType,
                    inputMoney: inputMoney,
                    amount: amount + amountAdded,
                    returnMoney: inputMoney - (amount + amountAdded),
                };

                await axios.post(config.apiServer + '/api/saleTemp/endSale', payload);
                fetchDataSaleTemp();


                document.getElementById('modalSale_btnClose')?.click();
                printBillAfterPay();
            }
        } catch (e) {
            Swal.fire({
                title: 'error',
                text: (e as Error).message,
                icon: 'error',
            });
        }
    };


    const printBillAfterPay = async () => {
        try {
            const sid = getCurrentShopId(); // ✅ แทน next_shop_id
            const payload = {
                tableNo: table,
                userId: Number(localStorage.getItem('next_user_id')),
                shopId: sid,
            };

            const res = await axios.post(config.apiServer + '/api/saleTemp/printBillAfterPay', payload);
            setTimeout(() => {
                setBillUrl(res.data.fileName);
                const button = document.getElementById('btnPrint') as HTMLButtonElement;
                button.click();
            }, 500);
        } catch (e) {
            Swal.fire({
                title: 'error',
                text: (e as Error).message,
                icon: 'error'
            });
        }
    };



    return (
        <>
            <div className="card mt-3">
                <div className="card-header">ขายสินค้า
                    <span className="badge bg-info text-dark ml-2">
                        [{shopId}] {shopName || '-'}
                    </span>
                </div>
                <div className="card-body">
                    <div className="row">
                        <div className="col-md-3">
                            <div className="input-group">
                                <div className="input-group-text">โต้ะ</div>
                                <input
                                    ref={myRef}
                                    type="text"
                                    className="form-control"
                                    value={table}
                                    onChange={e => setTable(Number(e.target.value))}
                                />
                            </div>
                        </div>
                        <div className="col-md-9">
                            <button className="btn btn-primary me-1" onClick={() => filterFoods('food')}>
                                <i className="fa fa-hamburger me-2"></i>
                                อาหาร
                            </button>
                            <button className="btn btn-primary me-1" onClick={() => filterFoods('drink')}>
                                <i className="fa fa-coffee me-2"></i>
                                เครื่องดื่ม
                            </button>
                            <button className="btn btn-primary me-1" onClick={() => filterFoods('all')}>
                                <i className="fa fa-list me-2"></i>
                                ทั้งหมด
                            </button>
                            <button disabled={saleTemps.length === 0} className="btn btn-danger" onClick={() => removeAllSaleTemp()}>
                                <i className="fa fa-times me-2"></i>
                                ล้างรายการ
                            </button>
                            {amount > 0 ?
                                <button className="btn btn-success ms-1" onClick={() => printBillBeforePay()}>
                                    <i className="fa fa-print me-2"></i>
                                    พิมพ์ใบแจ้งรายการ
                                </button>
                                : <></>
                            }
                        </div>
                    </div>

                    <div className="row mt-3">
                        <div className="col-md-9">
                            <div className="row g-1">
                                {foods.map((food: Food) =>
                                    <div className="col-md-3 col-lg-3 col-sm-4 col-6" key={food.id}>
                                        <div className="card">
                                            <img src={config.apiServer + '/uploads/' + food.img}
                                                style={{ height: '200px', objectFit: 'cover' }}
                                                alt={food.name}
                                                className="img-fluid"
                                                onClick={e => sale(food.id)}
                                            />
                                            <div className="card-body">
                                                <h5>{food.name}</h5>
                                                <p className="fw-bold text-success h4">{food.price} .-</p>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="col-md-3">
                            <div className="alert p-3 text-end h1 text-white bg-dark">
                                {(amount + amountAdded).toLocaleString('th-TH')} .-
                            </div>

                            {amount > 0 ?
                                <button
                                    data-bs-toggle="modal"
                                    data-bs-target="#modalSale"
                                    className="btn btn-success btn-block btn-lg pt-3 pb-3 mb-2">
                                    <i className="fa fa-check me-2"></i>
                                    จบการขาย
                                </button>
                                : <></>
                            }

                            {/* ✅ เริ่มกำหนดกล่อง scroll */}
                            <div
                                style={{
                                    maxHeight: "550px",        // ปรับความสูงกล่องที่เหมาะสม
                                    overflowY: "auto",         // ทำให้ scroll แนวตั้ง
                                    border: "2px solid #ccc",  // กรอบ
                                    padding: "5px",
                                    borderRadius: "10px",
                                    background: "#f8f9fa"      // พื้นหลังอ่อน
                                }}
                            >
                                {saleTemps.map((item: SaleTemp) => (
                                    <div key={item.id} className="d-grid mt-2">
                                        <div className="card">
                                            <div className="card-body">
                                                <div className="fw-bold">{item.Food.name}</div>
                                                <div>
                                                    {item.Food.price} x {item.qty} = {item.Food.price * item.qty}
                                                </div>

                                                <div className="mt-1">
                                                    <div className="input-group">
                                                        <button
                                                            // disabled={item.SaleTempDetails.length > 0}
                                                            disabled={item.qty <= 1}
                                                            className="input-group-text btn btn-primary"
                                                            // onClick={() => updateQty(item.id, item.qty - 1)}
                                                            onClick={() => updateQty(item.id, Math.max(1, item.qty - 1))}
                                                        >
                                                            <i className="fa fa-minus"></i>
                                                        </button>
                                                        <input
                                                            type="text"
                                                            className="form-control text-center fw-bold"
                                                            value={item.qty}
                                                            disabled
                                                        />
                                                        <button
                                                            // disabled={item.SaleTempDetails.length > 0}
                                                            className="input-group-text btn btn-primary"
                                                            onClick={() => updateQty(item.id, item.qty + 1)}
                                                        >
                                                            <i className="fa fa-plus"></i>
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="card-footer p-1">
                                                <div className="row g-1">
                                                    <div className="col-md-6">
                                                        <button
                                                            onClick={() => removeSaleTemp(item.id)}
                                                            className="btn btn-danger btn-block"
                                                        >
                                                            <i className="fa fa-times me-2"></i>
                                                            ยกเลิก
                                                        </button>
                                                    </div>
                                                    <div className="col-md-6">
                                                        <button
                                                            onClick={() => openModalEdit(item)}
                                                            data-bs-toggle="modal"
                                                            data-bs-target="#modalEdit"
                                                            className="btn btn-success btn-block"
                                                        >
                                                            <i className="fa fa-cog me-2"></i>
                                                            แก้ไข
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                            {/* ✅ จบกล่อง scroll */}
                        </div>
                    </div>
                </div>
            </div>

            <MyModal id="modalEdit" title="แก้ไขรายการ" modalSize="modal-xl">
                <div>
                    <button onClick={() => createSaleTempDetail()} className="btn btn-primary">
                        <i className="fa fa-plus me-2"></i>
                        เพิ่มรายการ
                    </button>
                </div>

                <table className="table table-bordered mt-3">
                    <thead>
                        <tr>
                            <th style={{ width: '60px' }}></th>
                            <th>ชื่ออาหาร</th>
                            <th style={{ width: '300px' }} className="text-center">รสชาติ</th>
                            <th style={{ width: '350px' }} className="text-center">ขนาด</th>
                        </tr>
                    </thead>
                    <tbody>
                        {saleTempDetails.map((item: SaleTempDetail) =>
                            <tr key={item.id}>
                                <td className="text-center">
                                    <button onClick={() => removeSaleTempDetail(item.id)} className="btn btn-danger">
                                        <i className="fa fa-times"></i>
                                    </button>
                                </td>
                                <td>{item.Food.name}</td>
                                <td className="text-center">
                                    {tastes.map((taste: Taste) =>
                                        item.tasteId === taste.id ?
                                            <button
                                                onClick={() => unSelectTaste(item.id, item.saleTempId)}
                                                className="btn btn-danger me-1"
                                                key={taste.id}>
                                                {taste.name}
                                            </button>
                                            :
                                            <button
                                                onClick={() => selectTaste(taste.id, item.id, item.saleTempId)}
                                                className="btn btn-outline-danger me-1"
                                                key={taste.id}>
                                                {taste.name}
                                            </button>
                                    )}
                                </td>
                                <td className="text-center">
                                    {sizes.map((size: Size) =>
                                        size.moneyAdded > 0 ?
                                            item.foodSizeId === size.id ?
                                                <button
                                                    onClick={() => unSelectSize(item.id, item.saleTempId)}
                                                    className="btn btn-success me-1"
                                                    key={size.id}>
                                                    +{size.moneyAdded} {size.name}
                                                </button>
                                                :
                                                <button
                                                    onClick={() => selectSize(size.id, item.id, item.saleTempId)}
                                                    className="btn btn-outline-success me-1"
                                                    key={size.id}>
                                                    +{size.moneyAdded} {size.name}
                                                </button>
                                            : <></>
                                    )}
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </MyModal>

            <MyModal id="modalSale" title="จบการขาย">
                <div className="fw-bold">รูปแบบการชำระเงิน</div>
                <div className="row mt-1">
                    <div className="col-md-6">
                        <button className={payType === 'cash'
                            ? 'btn btn-secondary btn-block btn-lg'
                            : 'btn btn-outline-secondary btn-block btn-lg'}
                            onClick={() => setPayType('cash')}>
                            <span className="h3">เงินสด</span>
                        </button>
                    </div>
                    <div className="col-md-6">
                        <button className={payType === 'transfer'
                            ? 'btn btn-secondary btn-block btn-lg'
                            : 'btn btn-outline-secondary btn-block btn-lg'}
                            onClick={() => setPayType('transfer')}>
                            <span className="h3">เงินโอน</span>
                        </button>
                    </div>
                </div>

                <div className="mt-3 fw-bold">ยอดเงิน</div>
                <div className="h1">
                    <input type="text" className="form-control text-end fs-4 p-4" value={amount + amountAdded} disabled />
                </div>

                <div className="mt-3 fw-bold">รับเงิน</div>
                <div className="row mt-1">
                    <div className="col-md-3">
                        <button
                            onClick={() => setInputMoney(50)}
                            className={inputMoney == 50
                                ? 'btn btn-secondary btn-block btn-lg'
                                : 'btn btn-outline-secondary btn-block btn-lg'}>
                            50
                        </button>
                    </div>
                    <div className="col-md-3">
                        <button
                            onClick={() => setInputMoney(100)}
                            className={inputMoney == 100
                                ? 'btn btn-secondary btn-block btn-lg'
                                : 'btn btn-outline-secondary btn-block btn-lg'}>
                            100
                        </button>
                    </div>
                    <div className="col-md-3">
                        <button
                            onClick={() => setInputMoney(500)}
                            className={inputMoney == 500
                                ? 'btn btn-secondary btn-block btn-lg'
                                : 'btn btn-outline-secondary btn-block btn-lg'}>
                            500
                        </button>
                    </div>
                    <div className="col-md-3">
                        <button
                            onClick={() => setInputMoney(1000)}
                            className={inputMoney == 1000
                                ? 'btn btn-secondary btn-block btn-lg'
                                : 'btn btn-outline-secondary btn-block btn-lg'}>
                            1,000
                        </button>
                    </div>
                </div>
                <input
                    className="form-control form-control-lg text-end mt-3 border-1 border-dark"
                    placeholder="0.00"
                    value={inputMoney}
                    onChange={e => setInputMoney(Number(e.target.value))}
                    type="number" />

                <div className="mt-3 fw-bold">เงินทอน</div>
                <div className="h1">
                    <input
                        type="text"
                        className="form-control text-end fs-4 p-4"
                        value={inputMoney - (amount + amountAdded)}
                        disabled />
                </div>

                <div className="row">
                    <div className="col-md-6">
                        <button
                            onClick={() => setInputMoney(amount + amountAdded)}
                            className="btn btn-primary btn-block btn-lg">
                            จ่ายพอดี
                        </button>
                    </div>
                    <div className="col-md-6">
                        <button
                            disabled={inputMoney - (amount + amountAdded) < 0}
                            onClick={() => endSale()}
                            className="btn btn-success btn-block btn-lg">
                            จบการขาย
                        </button>
                    </div>
                </div>
            </MyModal>

            <button id="btnPrint" style={{ display: 'none' }} data-bs-toggle="modal" data-bs-target="#modalPrint"></button>
            <MyModal id="modalPrint" title="พิมพ์เอกสาร">
                {billUrl && <iframe src={config.apiServer + '/' + billUrl} width="100%" height="600px"></iframe>}
            </MyModal>
        </>
    )
}