import { SmartLink } from '@/components/common/SmartLink';
import { getKursi, getKursiFromServ } from '@/api/getKursi';
import { getPage } from '@/api/getPage';
import { Paginator } from '@/components/ui/paginator';
import {
  convertDriveLink,
  convertUrl,
  convertUrl2,
  extractDriveFileId,
  updateImgSrcsInHtml,
  updateImgSrcsInHtml2,
} from '@/lib/utils';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { PageItem } from '@/type/pageItem';
import { ArrowLeft, Calendar, Download, User, Users2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams, useNavigate } from 'react-router-dom';
import { DataObject, TrainingItem } from '@/type/kursi';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import getClopot from '@/api/getClopot';
import MKHeadModal from '@/components/MKHeadModal';
import Header from '@/components/header';
import { User as UserAuth } from '@/type/auth';

const Kursi = () => {
  const itemsPerPage = 5;
  const [searchParams] = useSearchParams();
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [pageItems, setPageItems] = useState<TrainingItem[] | PageItem[] | DataObject[]>([]);
  const [allTeachers, setAllTeachers] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [topic, setTopic] = useState('all');
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const [mkModalOpen, setMkModalOpen] = useState(false);
  const [allItemsForModal, setAllItemsForModal] = useState<DataObject[]>([]);

  const [isAuthenticated, setIsAuthenticated] = useState(false);
  useEffect(() => {
    const checkAuth = async () => {
      const authService = await import('../api/authService');
      setIsAuthenticated(authService.default.isAuthenticated());
    };
    checkAuth();
  }, []);

  const [user, setUser] = useState<UserAuth | null>(null);

  useEffect(() => {
    const fetchUser = async () => {
      if (isAuthenticated) {
        const authService = await import('../api/authService');
        const userProfile = await authService.default.getProfile();
        setUser(userProfile);
      }
    };
    fetchUser();
  }, [isAuthenticated]);

  const location = useLocation();
  const navigate = useNavigate();

  // Функція для завантаження даних
  const fetchData = async (sheetId: string, selectedTopic: string) => {
    setLoading(true);
    try {
      const result = await getKursiFromServ(sheetId, selectedTopic);
      const { data, all } = result || { data: [], all: [] };
      if (result) {
        setPageItems(data || []);
        setAllTeachers(all || []);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  // Завантаження всіх курсів для модального вікна МК (незалежно від фільтру)
  const fetchAllForModal = async (sheetId: string) => {
    try {
      const result = await getKursiFromServ(sheetId, 'all');
      if (result?.data) {
        setAllItemsForModal(result.data as unknown as DataObject[]);
      }
    } catch (error) {
      console.error('Error fetching all items for modal:', error);
    }
  };

  // Єдиний ефект для завантаження даних
  // Дані залежать лише від таблиці й працівника. Номер сторінки (?page=) веде Paginator,
  // тож перехід між сторінками більше не перезавантажує дані.
  const urlParams = new URLSearchParams(location.search);
  const sheetId = urlParams.get('keyPages') || '1W6zD4eXSqCFW2iObVuNUyjj_hyS1aPi_tWe7Ce8dxWU';
  const topicParam = urlParams.get('titlePages') || 'all';

  useEffect(() => {
    setTopic(topicParam);
    fetchData(sheetId, topicParam);
    fetchAllForModal(sheetId);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- функції завантаження оголошені в компоненті
  }, [sheetId, topicParam]);

  const totalPages = Math.ceil(pageItems.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const visibleItems = pageItems.slice(startIndex, startIndex + itemsPerPage);

  const toggleExpanded = (id: string | number) => {
    const normalizedId = String(id);
    setExpandedId(expandedId === normalizedId ? null : normalizedId);
  };

  // Функції для роботи з чекбоксами
  const handleItemToggle = (itemId: string, checked: boolean) => {
    const newSelected = checked
      ? [...selectedItems, itemId]
      : selectedItems.filter(id => id !== itemId);

    setSelectedItems(newSelected);
  };

  const handleSelectAll = (checked: boolean) => {
    const newSelected = checked
      ? visibleItems.map(item => String(item.id ?? visibleItems.indexOf(item)))
      : [];
    setSelectedItems(newSelected);
  };

  const isAllSelected = visibleItems.length > 0 && selectedItems.length === visibleItems.length;
  const isPartiallySelected =
    selectedItems.length > 0 && selectedItems.length < visibleItems.length;

  return (
    <>
      <MKHeadModal
        open={mkModalOpen}
        onClose={() => setMkModalOpen(false)}
        allTeachers={allTeachers}
        allItems={allItemsForModal}
      />
      <div className="dark:bg-gray-70 min-h-screen bg-gray-50 dark:bg-gray-600">
        {/* Header */}
        <Header
          title={topic === 'all' ? 'Всі працівники' : topic}
          description={'Перегляд підвищення кваліфікації, формування клопотань'}
          className="bg-brand2-600 bg-gradient-to-br from-brand-600 via-brand-700 to-brand-800 py-20 py-8 text-white dark:from-gray-900 dark:via-gray-900 dark:to-gray-900 dark:text-brand2-800"
        />
        <div className="mx-auto mt-4 flex max-w-7xl justify-end px-4 sm:px-6 lg:px-8">
          <Button
            variant="outline"
            className="flex items-center gap-2 border-brand-700 text-brand-700 hover:bg-brand-50 dark:border-brand-400 dark:text-brand-400 dark:hover:bg-gray-700"
            onClick={() => setMkModalOpen(true)}
          >
            <Users2 className="h-4 w-4" />
            Для голів МК
          </Button>
        </div>
        {loading ? (
          <p className="py-10 text-center text-gray-500">Завантаження...</p>
        ) : (
          <>
            <div className="mx-auto mt-6 flex max-w-7xl items-center justify-center gap-4 px-4 dark:bg-gray-600 sm:px-6 lg:px-8">
              <label>Педагогічний працівник:</label>
              <Select
                value={topic}
                onValueChange={value => {
                  // Оновлюємо URL з новими параметрами
                  const params = new URLSearchParams(location.search);
                  if (value && value !== 'all') {
                    params.set('titlePages', value);
                  } else {
                    params.delete('titlePages');
                  }
                  params.delete('page'); // новий працівник — з першої сторінки
                  params.delete('offset');
                  setSelectedItems([]); // Скидаємо вибрані елементи
                  // Використовуємо navigate для оновлення URL
                  navigate(`${location.pathname}?${params.toString()}`, {
                    replace: true,
                  });
                }}
              >
                <SelectTrigger className="w-full md:w-96">
                  <SelectValue placeholder="Оберіть працівника" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Всі працівники</SelectItem>
                  {allTeachers.map(name => (
                    <SelectItem key={name} value={name}>
                      {name}
                    </SelectItem>
                  ))}
                </SelectContent>
                {selectedItems.length > 0 && (
                  <Button
                    className="ml-4"
                    onClick={() => {
                      getClopot(
                        Array.from(
                          new Set(
                            pageItems.filter(item => selectedItems.includes(String(item.id))),
                          ),
                        ) as DataObject[],
                      );
                    }}
                  >
                    Сформувати клопотання ({selectedItems.length})
                  </Button>
                )}
              </Select>
            </div>

            <TooltipProvider>
              <div className={'m-8 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8'}>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[50px]">Вибір ({selectedItems.length})</TableHead>
                      {topic === 'all' && (
                        <TableHead className="min-w-[200px]">Працівник</TableHead>
                      )}

                      <TableHead className="min-w-[250px]">Назва курсів</TableHead>
                      <TableHead className="w-[100px]">Всього, інкл., підтр.</TableHead>
                      <TableHead className="w-[120px]">Тип документа</TableHead>
                      <TableHead className="min-w-[200px]">Номер документа</TableHead>
                      <TableHead className="w-[120px]">Дата видачі</TableHead>
                    </TableRow>
                  </TableHeader>

                  <TableBody>
                    {visibleItems.map((item, index) => {
                      const itemId = item.id || String(index);
                      return (
                        <Tooltip key={item.id}>
                          <TooltipTrigger asChild>
                            <TableRow key={index}>
                              <TableCell>
                                <Checkbox
                                  checked={selectedItems.includes(String(itemId))}
                                  onCheckedChange={checked =>
                                    handleItemToggle(String(itemId), checked as boolean)
                                  }
                                  onClick={e => e.stopPropagation()}
                                />
                              </TableCell>
                              {topic === 'all' && (
                                <TableCell className="font-medium">
                                  {item['Працівник, який пройшов курсову підготовку']}
                                </TableCell>
                              )}

                              <TableCell>{item['Назва курсів, семінару, вебінару тощо']}</TableCell>
                              <TableCell className="text-center">
                                {item['Кількість годин']},{item['З них з інклюзії'] || '0'},
                                {item[
                                  'З них з надання психологічної підтримки учасникам освітнього процесу'
                                ] || '0'}
                              </TableCell>
                              <TableCell>
                                <SmartLink
                                  to={item['Фотокопія сертифікату, свідоцтва тощо'].split(', ')[0]}
                                  className="hover:underline"
                                  target="_blank"
                                >
                                  {item['Тип документа']}
                                </SmartLink>
                              </TableCell>
                              <TableCell>
                                {
                                  item[
                                    'Номер документа (якщо номера немає, вкажіть "бн" без лапок)'
                                  ]
                                }
                              </TableCell>
                              <TableCell>{item['Дата видачі документа']}</TableCell>
                            </TableRow>
                          </TooltipTrigger>
                          <TooltipContent className="max-w-md p-4">
                            <div className="space-y-2 text-sm">
                              <div>
                                <strong>Час уведення:</strong> {item['Позначка часу']}
                              </div>
                              <div>
                                <strong>Працівник:</strong>{' '}
                                {item['Працівник, який пройшов курсову підготовку']}
                              </div>
                              <div>
                                <strong>Курс:</strong>{' '}
                                {item['Назва курсів, семінару, вебінару тощо']}
                              </div>
                              <div>
                                <strong>Загальна кількість годин:</strong> {item['Кількість годин']}
                              </div>

                              <div>
                                <strong>Документ:</strong> {item['Тип документа']} №
                                {
                                  item[
                                    'Номер документа (якщо номера немає, вкажіть "бн" без лапок)'
                                  ]
                                }
                              </div>
                              <div>
                                <strong>Дата видачі:</strong> {item['Дата видачі документа']}
                              </div>
                              <div>
                                <strong>Організація:</strong>{' '}
                                {
                                  item[
                                    'Назва організації чи платформи, на базі якої проходила підготовка, навчання'
                                  ]
                                }
                              </div>

                              <div className="flex items-center justify-between gap-1">
                                <div className="max-w-sm">
                                  <img
                                    src={convertUrl2(item['Фотокопія сертифікату, свідоцтва тощо'])}
                                    loading="lazy"
                                    decoding="async"
                                    alt={item['Тип документа']}
                                    onError={e => {
                                      (e.currentTarget as HTMLImageElement).src =
                                        '/assets/images/no-image.png';
                                    }}
                                  />
                                </div>
                                <Button
                                  asChild
                                  className="flex items-center gap-2 rounded bg-brand-600 px-3 py-2 text-white transition hover:bg-brand-700"
                                >
                                  <SmartLink
                                    to={item['Фотокопія сертифікату, свідоцтва тощо']}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                  >
                                    <Download className="h-4 w-4" />
                                    Завантажити
                                  </SmartLink>
                                </Button>
                              </div>
                            </div>
                          </TooltipContent>
                        </Tooltip>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </TooltipProvider>
            <Paginator
              itemsPerPage={itemsPerPage}
              pageItems={pageItems}
              currentPage={currentPage}
              totalPages={totalPages}
              setCurrentPage={setCurrentPage}
            />
          </>
        )}
      </div>
    </>
  );
};

export default Kursi;
