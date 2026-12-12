import { LazyImage, firstPhoto } from '@/components/common/LazyImage';
import { Slider } from '@/components/ui/prevslider';
import { NewsItem } from '@/type/newsItem';
import { containsHtml } from '@/lib/utils';
import { Calendar, User } from 'lucide-react';

interface NewsRowCardProps {
  item: NewsItem;
  index: number;
  expandedId: string | null;
  onCardClick: (id: string) => void;
  onToggleExpanded: (id: string | number) => void;
}

const NewsRowCard = ({
  item,
  index,
  expandedId,
  onCardClick,
  onToggleExpanded,
}: NewsRowCardProps) => {
  const isExpanded = expandedId === String(item.id);
  const firstImage = firstPhoto(item['Фото']);
  const isHtml = containsHtml(item['Текст новини']);

  return (
    <article
      key={`${item.id}-${item['Позначка часу']}`}
      className="animate-fade-in cursor-pointer overflow-hidden rounded-xl bg-white shadow-lg transition-shadow duration-300 hover:shadow-xl dark:bg-gray-800"
      style={{ animationDelay: `${index * 150}ms` }}
      onClick={() => onCardClick(String(item.id))}
    >
      <div className={`flex ${isExpanded ? 'flex-col' : 'flex-row'}`}>
        <LazyImage
          src={firstImage}
          size={isExpanded ? 1280 : 640}
          alt={item['Назва новини']}
          className={`flex-shrink-0 object-cover transition-all duration-500 ${
            isExpanded
              ? 'max-h-[500px] w-full object-contain'
              : 'h-40 w-48 rounded-l-xl sm:h-44 sm:w-56'
          }`}
        />
        <div className="flex flex-1 flex-col justify-between p-5">
          <div>
            <div className="mb-2 flex items-center space-x-3 text-xs text-gray-500 dark:text-gray-400">
              <div className="flex items-center space-x-1">
                <Calendar className="h-3.5 w-3.5" />
                <span>{item['Позначка часу']}</span>
              </div>
              <div className="flex items-center space-x-1">
                <User className="h-3.5 w-3.5" />
                <span>{item['Електронна адреса']}</span>
              </div>
            </div>

            <h2 className="mb-2 text-lg font-bold leading-snug text-gray-900 transition-colors hover:text-brand-600 dark:text-gray-300">
              {item['Назва новини']}
            </h2>

            {isExpanded ? (
              <>
                {isHtml ? (
                  <div
                    className="mb-4 text-sm leading-relaxed text-gray-600 transition-all duration-300 dark:text-gray-400"
                    dangerouslySetInnerHTML={{ __html: item['Текст новини'] }}
                  />
                ) : (
                  <div className="mb-4 whitespace-pre-wrap text-sm leading-relaxed text-gray-600 transition-all duration-300 dark:text-gray-400">
                    {item['Текст новини']}
                  </div>
                )}
                <Slider item={item} />
              </>
            ) : (
              <p className="line-clamp-2 whitespace-pre-wrap text-sm leading-relaxed text-gray-500 dark:text-gray-400">
                {item['Текст новини'].replace(/<\/?[^>]+(>|$)/g, '')}
              </p>
            )}
          </div>

          {item['Текст новини'].split('\n').length > 2 && (
            <button
              onClick={e => {
                e.stopPropagation();
                onToggleExpanded(item.id);
              }}
              className="mt-3 self-start text-sm font-semibold text-brand-600 transition-colors hover:text-brand-700"
            >
              {isExpanded ? 'Згорнути ↑' : 'Читати повністю →'}
            </button>
          )}
        </div>
      </div>
    </article>
  );
};

export default NewsRowCard;
