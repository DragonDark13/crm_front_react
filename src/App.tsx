import React, {lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {
    Button,
    Box,
    Drawer,
    Grid,
    IconButton, Badge, CssBaseline, Alert
} from '@mui/material';


import NotificationImportantIcon from '@mui/icons-material/NotificationImportant';
import CloseIcon from '@mui/icons-material/Close';


//TODO add handle error
//TODO сторінкі Товари Продажі Упаковки


import './scss/main.scss';

const ReportsAnalytics = lazy(() => import("./components/pages/ReportsAnalytics"));
const HomePage = lazy(() => import("./components/pages/HomePage"));
const ProductsCatalog = lazy(() => import("./components/pages/ProductsCatalog"));
const ClientsManagement = lazy(() => import("./components/pages/ClientsManagement"));
const Purchases = lazy(() => import("./components/pages/PurchasesPage/Purchases"));
const PackagingMaterialList = lazy(() => import("./components/pages/PackagingMaterial/PackagingMaterialList"));
const InvestmentsPage = lazy(() => import("./components/pages/InvestmentsPage"));
const FinancialJournalPage = lazy(() => import("./components/pages/FinancialJournalPage"));
const ProductPurchaseImportPage = lazy(() => import("./components/pages/ProductPurchaseImportPage"));
const CustomerReturnsPage = lazy(() => import("./components/pages/CustomerReturnsPage"));
const SupplierPage = lazy(() => import("./components/pages/SupplierPage/SupplierPage"));
const Sales = lazy(() => import("./components/pages/Sales/Sales"));
const OrdersPage = lazy(() => import("./components/pages/OrdersPage"));
const GiftSetsPage = lazy(() => import("./components/pages/GiftSetsPage/GiftSetsPage"));
const Login = lazy(() => import("./components/Login/Login"));
const DatabaseSettingsPage = lazy(() => import("./components/pages/DatabaseSettingsPage"));

import {Navigate, Route, Routes, useNavigate} from 'react-router-dom';
import {Sidebar} from "./components/Dachboard/Sidebar";
import ProtectedRoute from "./components/ProtectedRoute/ProtectedRoute";
import ExitToAppIcon from "@mui/icons-material/ExitToApp";
import LoginIcon from "@mui/icons-material/Login";
import {useAuth} from "./components/context/AuthContext";
import {useProducts} from "./components/Provider/ProductContext";
import {IProduct, IStateFilters, modalNames, ModalNames} from "./utils/types";
import {useSnackbarMessage} from "./components/Provider/SnackbarMessageContext";
import NotificationPanel from "./components/NotificationPanel/NotificationPanel";


function App() {

    const tableRowRefs = useRef<Record<number, HTMLTableRowElement | null>>({});

    const {products} = useProducts();

    const {isAuthenticated, roles, logout} = useAuth();
    const {showSnackbarMessage} = useSnackbarMessage()
    const lowQuantityProducts = useMemo(
        () => products.filter(product => product.available_quantity < 5),
        [products]
    );
    const [modalState, setModalState] = useState<Record<ModalNames, boolean>>(
        Object.fromEntries(modalNames.map(modal => [modal, false])) as Record<ModalNames, boolean>
    );
    const [order, setOrder] = useState<'asc' | 'desc'>('asc'); // Порядок сортування (asc/desc)
    const [itemsPerPage, setItemsPerPage] = useState(10); // Додайте цей рядок
    const [currentPage, setCurrentPage] = useState(0);


    const sortProducts = useCallback((products: IProduct[], comparator: (a: IProduct, b: IProduct) => number) => {
        const stabilizedProducts = products.map((el, index) => [el, index] as [IProduct, number]);
        stabilizedProducts.sort((a, b) => {
            const order = comparator(a[0], b[0]);
            if (order !== 0) return order;
            return a[1] - b[1];  // This is fine because index is a number
        });
        return stabilizedProducts.map((el) => el[0]);
    }, []);


    const [filters, setFilters] = useState<IStateFilters>({
        categories: [] as number[],
        suppliers: [] as number[],
        priceRange: [0, 1000] as [number, number],
    });
    const [searchTerm, setSearchTerm] = useState('');

    const [orderBy, setOrderBy] = useState<keyof IProduct>('name'); // Колонка для сортування

    const [selectedLowProductId, setSelectedLowProductId] = useState<number | null>(null);

    const [filteredAndSearchedProducts, setFilteredAndSearchedProducts] = useState<IProduct[]>([])

    const getFieldValue = useCallback((product: IProduct, field: keyof IProduct): string => {
        if (field === 'supplier') {
            return product.supplier?.name || ''; // Повертає ім'я постачальника або порожній рядок
        }
        return '';
    }, []);

    const getComparator = useCallback((order: 'asc' | 'desc', orderBy: keyof IProduct) => {
        return (a: IProduct, b: IProduct) => {
            const getValue = (product: IProduct): string | number => {
                if (orderBy === 'supplier') {
                    return product.supplier?.name ?? '';
                }

                return (product[orderBy] as string | number | null | undefined) ?? '';
            };

            const aValue = getValue(a);
            const bValue = getValue(b);
            const comparison = typeof aValue === 'number' && typeof bValue === 'number'
                ? aValue - bValue
                : String(aValue).localeCompare(String(bValue), 'uk', {
                    numeric: true,
                    sensitivity: 'base'
                });

            return order === 'desc' ? -comparison : comparison;
        };
    }, []);

    const handleModalOpen = useCallback((modal: ModalNames) => {
        setModalState(prevState => ({...prevState, [modal]: true}));
    }, []);


    const handleModalClose = useCallback((modal: ModalNames) => {
        setModalState(prevState => ({...prevState, [modal]: false}));
        // resetStatesMap[modal]?.(); // Виклик відповідної функції скидання
    }, []);

    const resetFilters = () => {
        setFilters({
            categories: [],
            suppliers: [],
            priceRange: [0, Math.max(...products.map(product => product.selling_price_per_item)) || 1000]
        })
        // Скидаємо діапазон цін
    }


    // const handleListItemClick = (productId: number) => {
    //     console.log("Натиснули на товар з ID:", productId);
    //
    //     // Спочатку скидаємо фільтри
    //     // resetFiltersAndOrderAndSearch();
    //     resetFilters()
    //     setSelectedLowProductId(productId);  // Встановлюємо ID обраного продукту
    //
    //     setSearchTerm(''); // Скидання пошуку
    //     console.log("Фільтри скинуті");
    //
    //     // Знайти рядок таблиці за ID продукту
    //     const sortedProducts = sortProducts(filteredAndSearchedProducts, getComparator(order, orderBy));
    //     const rowIndex = sortedProducts.findIndex(product => product.id === productId);
    //     console.log("Знайдений індекс продукту:", rowIndex);
    //
    //     if (rowIndex !== -1) {
    //         // Обчислити, на якій сторінці знаходиться цей продукт
    //         const targetPage = Math.floor(rowIndex / itemsPerPage);
    //         console.log("Продукт знаходиться на сторінці:", targetPage);
    //         console.log(currentPage);
    //         // Змінюємо сторінку
    //         setCurrentPage(targetPage);
    //
    //         // Використати setTimeout для прокрутки, щоб дати час на оновлення сторінки
    //         setTimeout(() => {
    //             const rowElement = tableRowRefs.current[rowIndex];
    //             console.log("Елемент рядка таблиці:", rowElement);
    //
    //             if (rowElement) {
    //                 handleModalClose("openNotificationDrawer")
    //                 console.log("Прокрутка до елемента:", rowElement);
    //                 rowElement.scrollIntoView({behavior: 'smooth', block: 'center'});
    //             } else {
    //                 console.log("Елемент не знайдено для індексу:", rowIndex);
    //             }
    //         }, 100);
    //
    //         setTimeout(() => {
    //             setSelectedLowProductId(null)
    //         }, 3000)
    //     } else {
    //         console.log("Продукт з ID", productId, "не знайдений");
    //     }
    // };


    const handleListItemClick = (productId: number) => {
        resetFilters();
        setSearchTerm('');
        setSelectedLowProductId(productId);
        handleModalClose("openNotificationDrawer");

    };

    const scrollToSelectedRow = () => {
        if (selectedLowProductId == null) return;

        const row = tableRowRefs.current[selectedLowProductId];
        row?.scrollIntoView({
            behavior: 'smooth',
            block: 'center'
        });
    };

    useEffect(() => {
        if (selectedLowProductId == null) return;

        const sortedProducts = sortProducts(
            filteredAndSearchedProducts,
            getComparator(order, orderBy)
        );

        const rowIndex = sortedProducts.findIndex(
            product => product.id === selectedLowProductId
        );

        if (rowIndex === -1) return;

        const targetPage = Math.floor(rowIndex / itemsPerPage);
        if (currentPage!==targetPage) setCurrentPage(targetPage);
    }, [
        selectedLowProductId,
        filteredAndSearchedProducts,
        order,
        orderBy,
        itemsPerPage,
        currentPage,
        sortProducts,
        getComparator
    ]);

    useLayoutEffect(() => {
        if (selectedLowProductId == null) return;

        const row = tableRowRefs.current[selectedLowProductId];
        if (!row) return;


        // ⬇️ scroll
        row.scrollIntoView({
            behavior: 'smooth',
            block: 'center'
        });


        // ⏱ автоочистка через 10 секунд
        const timeoutId = setTimeout(() => {
            setSelectedLowProductId(null);
        }, 5_000);

        // 🧹 cleanup
        return () => clearTimeout(timeoutId);

    }, [selectedLowProductId, currentPage]);


    useEffect(() => {
        lowQuantityProducts.length > 0 ? handleModalOpen("snackbarNotifyOpen") : handleModalClose("snackbarNotifyOpen")
    }, [lowQuantityProducts, handleModalOpen, handleModalClose]);

    const handleLogout = async () => {
        try {
            await logout();
        } catch (error) {
            console.error('Logout request failed', error);
        }
    };


    const navigate = useNavigate();


    const productsCatalogElement = (
        <ProductsCatalog
                                    onRowRef={(el, productId) => {
                                        tableRowRefs.current[productId] = el;
                                    }}
                                    setSearchTerm={setSearchTerm}
                                    searchTerm={searchTerm}
                                    products={products}
                                    isAuthenticated={roles.includes('manager')}
                                    showSnackbarMessage={showSnackbarMessage}
                                    lowQuantityProducts={lowQuantityProducts}
                                    modalState={modalState}
                                    setModalState={setModalState}
                                    order={order}
                                    setOrder={setOrder}
                                    itemsPerPage={itemsPerPage}
                                    setItemsPerPage={setItemsPerPage}
                                    currentPage={currentPage}
                                    setCurrentPage={setCurrentPage}
                                    sortProducts={sortProducts}
                                    filters={filters}
                                    setFilters={setFilters}
                                    orderBy={orderBy}
                                    setOrderBy={setOrderBy}
                                    selectedLowProductId={selectedLowProductId}
                                    setSelectedLowProductId={setSelectedLowProductId}
                                    filteredAndSearchedProducts={filteredAndSearchedProducts}
                                    getComparator={getComparator}
                                    getFieldValue={getFieldValue}
                                    setFilteredAndSearchedProducts={setFilteredAndSearchedProducts}
                                    resetFilters={resetFilters}
                                />
    );

    return (
        <React.Fragment>
            <CssBaseline/>
            <Box display="flex" sx={{backgroundColor: '#f5f6fa', minHeight: '100vh'}}>
                {/* Бічна панель */}
                <Sidebar/>

                <Box className="crm-app-content" sx={{flex: 1, marginLeft: 'calc(80px)', padding: 3, paddingBottom: 6}}>
                    {import.meta.env.VITE_DEMO_MODE === 'true' && (
                        <Alert severity="info" sx={{mb: 2}}>
                            Демонстраційний режим — усі дані тестові та зберігаються лише у цьому браузері.
                        </Alert>
                    )}

                    <div style={{
                        position: "absolute",
                        top: 16,
                        right: 16,
                        display: "flex",
                        alignItems: "center",
                        gap: "10px"
                    }}>
                        {lowQuantityProducts.length > 0 && (
                            <IconButton
                                onClick={() => handleModalOpen("openNotificationDrawer")}
                                title={`Товарів із низьким залишком: ${lowQuantityProducts.length}`} // Tooltip for low quantity products
                            >
                                <Badge badgeContent={lowQuantityProducts.length} color="error">
                                    <NotificationImportantIcon/>
                                </Badge>
                            </IconButton>
                        )}
                        {isAuthenticated ? (
                            <Button variant={"text"} onClick={handleLogout} title="Вийти" endIcon={<ExitToAppIcon/>}>
                                Вийти
                            </Button>
                        ) : (
                            <Button
                                variant={"text"}
                                onClick={() => navigate('/crm_front_react/login')}
                                title="Увійти"
                                endIcon={<LoginIcon/>}
                            >
                                Увійти
                            </Button>
                        )}
                    </div>

                    <Drawer
                        classes={{
                            paper: "filter_container"
                        }}
                        anchor="right"
                        open={modalState.openNotificationDrawer}
                        slotProps={
                        {transition:{onExited: () => {
                                    scrollToSelectedRow();
                                }}
                        }}


                        onClose={() => handleModalClose("openNotificationDrawer")}>
                        <Grid p={1} container>
                            <Grid item xs={12}>
                                <Button fullWidth endIcon={<CloseIcon/>} variant={"outlined"}
                                        onClick={() => handleModalClose("openNotificationDrawer")}>
                                    Закрити
                                </Button></Grid>
                        </Grid>
                        <NotificationPanel handleListItemClick={handleListItemClick}
                                           lowQuantityProducts={lowQuantityProducts}/>
                    </Drawer>

                    {/*<SpeedDial/>*/}
                    <Suspense fallback={<div>Завантаження сторінки...</div>}>
                        <Routes>
                            <Route path="/crm_front_react/login" element={<Login/>}/>
                            <Route
                                path="/crm_front_react/dashboard"
                                element={<Navigate to="/crm_front_react/analytics" replace />}
                            />
                            <Route path="/crm_front_react/" element={<ProtectedRoute allowedRoles={['guest', 'manager']} element={<HomePage/>}/>}/>
                            <Route path="/crm_front_react/gift_sets" element={<ProtectedRoute allowedRoles={['manager']} element={<GiftSetsPage/>}/>}/>
                            <Route path="/crm_front_react/clients" element={<ProtectedRoute allowedRoles={['manager']} element={<ClientsManagement/>}/>}/>
                            <Route path="/crm_front_react/sales" element={<ProtectedRoute allowedRoles={['manager']} element={<Sales/>}/>}/>
                            <Route path="/crm_front_react/orders" element={<ProtectedRoute allowedRoles={["manager"]} element={<OrdersPage/>}/>}/>
                            <Route path="/crm_front_react/products" element={<ProtectedRoute allowedRoles={['guest', 'manager']} element={productsCatalogElement}/>}/>

                            <Route path="/crm_front_react/purchases" element={<ProtectedRoute allowedRoles={['manager']} element={<Purchases/>}/>}/>
                            <Route path="/crm_front_react/financial-journal" element={<ProtectedRoute allowedRoles={['manager']} element={<FinancialJournalPage/>}/>}/>
                            <Route path="/crm_front_react/import-purchases" element={<ProtectedRoute allowedRoles={['manager']} element={<ProductPurchaseImportPage/>}/>}/>
                            <Route path="/crm_front_react/returns" element={<ProtectedRoute allowedRoles={['manager']} element={<CustomerReturnsPage/>}/>}/>
                            <Route path="/crm_front_react/analytics" element={<ProtectedRoute allowedRoles={['manager']} element={<ReportsAnalytics/>}/>}/>
                            <Route path="/crm_front_react/packaging" element={<ProtectedRoute allowedRoles={['manager']} element={<PackagingMaterialList/>}/>}/>
                            <Route path="/crm_front_react/other-investments" element={<ProtectedRoute allowedRoles={['manager']} element={<InvestmentsPage/>}/>}/>
                            <Route path="/crm_front_react/suppliers" element={<ProtectedRoute allowedRoles={['manager']} element={<SupplierPage/>}/>}/>
                            <Route path="/crm_front_react/database-settings" element={<ProtectedRoute allowedRoles={['manager']} element={<DatabaseSettingsPage/>}/>}/>

                        </Routes>
                    </Suspense>
                </Box>
            </Box>
        </React.Fragment>
    );
}

export default App;
