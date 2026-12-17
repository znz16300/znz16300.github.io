// Посилання, яке саме вирішує, як відкривати адресу.
//
//  • Повна адреса (https://…, mailto:, tel:) → звичайне посилання браузера.
//    Це важливо для адрес на тому ж домені, але з ІНШОГО репозиторію GitHub Pages
//    (напр. https://znz16300.github.io/career/): <Link> React Router вважав би їх
//    сторінками цього сайту й показував 404.
//  • Відносна адреса (/news, ./page?…) → <Link> без перезавантаження сторінки.
//    Якщо такої сторінки в застосунку немає, NotFound сам перепитає сервер
//    (див. pages/NotFound.tsx), тож і '/career/' без домену теж відкриється.
//  • Порожня адреса → просто вміст без посилання.
import { forwardRef, type AnchorHTMLAttributes } from 'react';
import { Link } from 'react-router-dom';

const ABSOLUTE = /^(?:[a-z][a-z\d+.-]*:|\/\/)/i;

/** './page?x' → '/page?x'; пробіли по краях прибираються */
export const normalizeHref = (href: string | undefined | null) =>
  (href ?? '').trim().replace(/^\.\//, '/');

export const isAbsoluteUrl = (href: string) => ABSOLUTE.test(href);

interface SmartLinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  to: string | undefined | null;
}

export const SmartLink = forwardRef<HTMLAnchorElement, SmartLinkProps>(
  ({ to, children, target, rel, ...rest }, ref) => {
    const href = normalizeHref(to);

    if (!href) {
      return <span className={rest.className}>{children}</span>;
    }

    const safeRel = target === '_blank' ? (rel ?? 'noopener noreferrer') : rel;

    if (isAbsoluteUrl(href)) {
      return (
        <a ref={ref} href={href} target={target} rel={safeRel} {...rest}>
          {children}
        </a>
      );
    }

    return (
      <Link ref={ref} to={href} target={target} rel={safeRel} {...rest}>
        {children}
      </Link>
    );
  },
);
SmartLink.displayName = 'SmartLink';
