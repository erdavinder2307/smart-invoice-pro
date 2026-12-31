import React from 'react';
import { act, render } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import RouteSeoManager from '../../seo/RouteSeoManager';
import SeoHead from '../../seo/SeoHead';

let navigate;
const Navigator = () => {
  navigate = useNavigate();
  return null;
};

const open = (path) =>
  render(
    <HelmetProvider>
      <MemoryRouter initialEntries={[path]}>
        <Navigator />
        <RouteSeoManager />
        <Routes>
          <Route path="/features" element={<SeoHead title="Features" canonicalPath="/features" />} />
          <Route path="/signup" element={<SeoHead title="Create Account | Solidev Books" canonicalPath="/signup" robots="noindex,follow" />} />
          <Route path="*" element={<p>page</p>} />
        </Routes>
      </MemoryRouter>
    </HelmetProvider>
  );

const all = (selector, attribute) =>
  [...document.head.querySelectorAll(selector)].map((tag) => (attribute ? tag.getAttribute(attribute) : tag.textContent));

const expectTags = ({ title, canonical, robots }) => {
  expect(all('title')).toEqual([title]);
  expect(all('meta[property="og:title"]', 'content')).toEqual([title]);
  expect(all('link[rel="canonical"]', 'href')).toEqual([canonical]);
  expect(all('meta[name="robots"]', 'content')).toEqual([robots]);
  expect(all('meta[property="og:image"]', 'content')).toHaveLength(1);
};

describe('page tags', () => {
  beforeEach(() => {
    // The defaults that public/index.html ships with.
    document.head.innerHTML = `
      <title data-seo-default>Site</title>
      <meta data-seo-default name="robots" content="index,follow">
      <meta data-seo-default property="og:title" content="Site">
      <meta data-seo-default property="og:image" content="/logo512.png">`;
  });

  it('shows one set of tags, the page\'s own, also after moving between pages', () => {
    open('/features');
    const features = { title: 'Features | Solidev Books', canonical: 'https://www.solidevbooks.com/features', robots: 'index,follow' };
    expectTags(features);

    act(() => navigate('/invoices'));
    expectTags({ title: 'Application Portal | Solidev Books', canonical: 'https://www.solidevbooks.com/invoices', robots: 'noindex,nofollow' });

    act(() => navigate('/features'));
    expectTags(features);
  });

  it('does not add the general tags or a second site name to a page like /signup', () => {
    open('/signup');
    expectTags({ title: 'Create Account | Solidev Books', canonical: 'https://www.solidevbooks.com/signup', robots: 'noindex,follow' });
  });

  it('keeps a home page without its own tags open to search engines', () => {
    open('/');
    expectTags({
      title: 'Solidev Books | Workflow-Driven Financial Operating System',
      canonical: 'https://www.solidevbooks.com/',
      robots: 'index,follow',
    });
  });
});
