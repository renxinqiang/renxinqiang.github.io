(function () {
  'use strict';

  /* ------------------------------------------------------------------------
     Toast Helper
     ------------------------------------------------------------------------ */
  var toastTimer = null;
  function showToast(message) {
    var toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toast.classList.remove('is-show');
    }, 2000);
  }

  /* ------------------------------------------------------------------------
     Theme Toggle (Light / Dark)
     ------------------------------------------------------------------------ */
  var onThemeChangeCallbacks = [];
  var themeToggle = document.getElementById('theme-toggle');
  if (themeToggle) {
    themeToggle.addEventListener('click', function () {
      var current = document.documentElement.getAttribute('data-theme') || 'light';
      var next = current === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      try {
        localStorage.setItem('theme', next);
      } catch (e) {}
      onThemeChangeCallbacks.forEach(function (fn) {
        try { fn(next); } catch (err) {}
      });
    });
  }

  /* ------------------------------------------------------------------------
     Mobile Navigation Drawer
     ------------------------------------------------------------------------ */
  var mobileBtn = document.getElementById('mobile-menu-toggle');
  var mobileNav = document.getElementById('mobile-nav');
  if (mobileBtn && mobileNav) {
    mobileBtn.addEventListener('click', function () {
      var isHidden = mobileNav.hasAttribute('hidden');
      if (isHidden) {
        mobileNav.removeAttribute('hidden');
        mobileBtn.setAttribute('aria-expanded', 'true');
      } else {
        mobileNav.setAttribute('hidden', '');
        mobileBtn.setAttribute('aria-expanded', 'false');
      }
    });

    mobileNav.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        mobileNav.setAttribute('hidden', '');
        mobileBtn.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* ------------------------------------------------------------------------
     Reading Progress Bar & Back to Top
     ------------------------------------------------------------------------ */
  var progressBar = document.getElementById('reading-progress');
  var backToTop = document.getElementById('back-to-top');

  function onScroll() {
    var scrollTop = window.scrollY || document.documentElement.scrollTop;
    if (progressBar) {
      var docHeight = document.documentElement.scrollHeight - window.innerHeight;
      var pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
      progressBar.style.width = pct.toFixed(1) + '%';
    }
    if (backToTop) {
      if (scrollTop > 360) {
        backToTop.classList.add('is-visible');
      } else {
        backToTop.classList.remove('is-visible');
      }
    }
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  if (backToTop) {
    backToTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  /* ------------------------------------------------------------------------
     Article Enhancements: TOC, Heading Anchors, Tables, Code Copy, Captions
     ------------------------------------------------------------------------ */
  var postContent = document.getElementById('post-content');
  var proseEl = postContent || document.querySelector('.prose');

  if (proseEl) {
    // Convert ```mermaid code blocks before attaching code-copy toolbars
    var mermaidElements = [];
    var mermaidBlocks = proseEl.querySelectorAll('div.language-mermaid, pre > code.language-mermaid');
    mermaidBlocks.forEach(function (node) {
      var container = node.tagName === 'CODE' ? (node.closest('.highlighter-rouge') || node.parentElement) : node;
      if (!container || !container.parentNode) return;
      var codeEl = node.tagName === 'CODE' ? node : node.querySelector('code');
      var source = (codeEl ? codeEl.textContent : container.textContent || '').trim();
      if (!source) return;

      var wrap = document.createElement('div');
      wrap.className = 'mermaid-wrap';

      var target = document.createElement('div');
      target.className = 'mermaid';
      target.setAttribute('data-mermaid-source', source);
      target.textContent = source;

      wrap.appendChild(target);
      container.parentNode.replaceChild(wrap, container);
      mermaidElements.push(target);
    });

    if (mermaidElements.length > 0) {
      var fitMermaidSvgs = function () {
        mermaidElements.forEach(function (el) {
          var svg = el.querySelector('svg');
          if (!svg || typeof svg.getBBox !== 'function') return;
          try {
            var bbox = svg.getBBox();
            if (!bbox || !bbox.width || !bbox.height) return;

            var pad = 16;
            var vx = bbox.x - pad;
            var vy = bbox.y - pad;
            var vw = Math.ceil(bbox.width + pad * 2);
            var vh = Math.ceil(bbox.height + pad * 2);

            svg.setAttribute('viewBox', vx + ' ' + vy + ' ' + vw + ' ' + vh);
            svg.removeAttribute('height');

            var wrap = el.closest('.mermaid-wrap');
            var availW = wrap ? Math.max(300, wrap.clientWidth - 32) : 700;

            if (vw <= availW) {
              svg.setAttribute('width', String(vw));
              svg.style.width = vw + 'px';
              svg.style.maxWidth = '100%';
              svg.style.minWidth = '';
            } else if (vw <= availW * 1.45) {
              // Moderate width: scale gently to fit card cleanly with no scrollbar
              svg.setAttribute('width', '100%');
              svg.style.width = '100%';
              svg.style.maxWidth = vw + 'px';
              svg.style.minWidth = '';
            } else {
              // Very wide diagram: keep readable minimum width and scroll smoothly inside card
              var targetW = Math.min(vw, Math.round(availW * 1.35));
              svg.setAttribute('width', String(targetW));
              svg.style.width = targetW + 'px';
              svg.style.maxWidth = 'none';
              svg.style.minWidth = targetW + 'px';
            }
            svg.style.height = 'auto';
          } catch (err) {}
        });
      };

      var renderAllMermaid = function () {
        if (!window.mermaid) return;
        var isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        window.mermaid.initialize({
          startOnLoad: false,
          theme: isDark ? 'dark' : 'neutral',
          securityLevel: 'loose',
          flowchart: {
            useMaxWidth: false,
            htmlLabels: true,
            curve: 'basis'
          },
          sequence: {
            useMaxWidth: false
          },
          pie: {
            useMaxWidth: false
          },
          fontFamily: '-apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Noto Sans SC", "Microsoft YaHei", sans-serif'
        });

        mermaidElements.forEach(function (el) {
          el.removeAttribute('data-processed');
          el.textContent = el.getAttribute('data-mermaid-source') || '';
        });

        if (typeof window.mermaid.run === 'function') {
          window.mermaid.run({ nodes: mermaidElements }).then(function () {
            requestAnimationFrame(fitMermaidSvgs);
          }).catch(function (err) {
            if (window.console && console.warn) console.warn('Mermaid render error:', err);
          });
        } else if (typeof window.mermaid.init === 'function') {
          window.mermaid.init(undefined, mermaidElements);
          requestAnimationFrame(fitMermaidSvgs);
        }
      };

      onThemeChangeCallbacks.push(renderAllMermaid);
      var resizeTimer = null;
      window.addEventListener('resize', function () {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(fitMermaidSvgs, 150);
      });

      var loadMermaidScript = function (urls, index) {
        if (window.mermaid) {
          renderAllMermaid();
          return;
        }
        if (index >= urls.length) return;
        var script = document.createElement('script');
        script.src = urls[index];
        script.async = true;
        script.onload = renderAllMermaid;
        script.onerror = function () {
          loadMermaidScript(urls, index + 1);
        };
        document.head.appendChild(script);
      };

      loadMermaidScript([
        'https://cdn.jsdelivr.net/npm/mermaid@10/dist/mermaid.min.js',
        'https://unpkg.com/mermaid@10/dist/mermaid.min.js'
      ], 0);
    }

    // Wrap tables for safe horizontal scrolling on small screens
    proseEl.querySelectorAll('table').forEach(function (table) {
      if (table.parentElement && table.parentElement.classList.contains('table-wrap')) return;
      var wrap = document.createElement('div');
      wrap.className = 'table-wrap';
      table.parentNode.insertBefore(wrap, table);
      wrap.appendChild(table);
    });

    // Code block toolbar (language label + copy button)
    var codeContainers = proseEl.querySelectorAll('.highlighter-rouge, pre');
    codeContainers.forEach(function (block) {
      if (block.tagName === 'PRE' && block.closest('.highlighter-rouge')) return;
      if (block.querySelector('.code-toolbar')) return;

      var pre = block.tagName === 'PRE' ? block : block.querySelector('pre');
      if (!pre) return;

      var lang = 'CODE';
      var classList = (block.className || '') + ' ' + ((pre.querySelector('code') && pre.querySelector('code').className) || '');
      var match = classList.match(/language-([a-zA-Z0-9_+-]+)/);
      if (match && match[1]) {
        var rawLang = match[1].toLowerCase();
        lang = rawLang === 'plaintext' || rawLang === 'text' ? 'TEXT' : rawLang.toUpperCase();
      }

      var toolbar = document.createElement('div');
      toolbar.className = 'code-toolbar';

      var langEl = document.createElement('span');
      langEl.className = 'code-lang';
      langEl.textContent = lang;

      var copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'code-copy-btn';
      copyBtn.textContent = '复制';

      copyBtn.addEventListener('click', function () {
        var codeText = pre.innerText.replace(/\n$/, '');
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(codeText).then(function () {
            copyBtn.textContent = '已复制';
            copyBtn.classList.add('is-copied');
            setTimeout(function () {
              copyBtn.textContent = '复制';
              copyBtn.classList.remove('is-copied');
            }, 1800);
          });
        } else {
          var ta = document.createElement('textarea');
          ta.value = codeText;
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          document.body.removeChild(ta);
          copyBtn.textContent = '已复制';
          copyBtn.classList.add('is-copied');
          setTimeout(function () {
            copyBtn.textContent = '复制';
            copyBtn.classList.remove('is-copied');
          }, 1800);
        }
      });

      toolbar.appendChild(langEl);
      toolbar.appendChild(copyBtn);

      if (block.tagName === 'PRE') {
        var outer = document.createElement('div');
        outer.className = 'highlighter-rouge';
        block.parentNode.insertBefore(outer, block);
        outer.appendChild(toolbar);
        outer.appendChild(block);
      } else {
        block.insertBefore(toolbar, block.firstChild);
      }
    });

    // Enhance standalone images with caption + lightbox trigger
    var lightbox = document.getElementById('lightbox');
    var lightboxImg = document.getElementById('lightbox-img');
    var lightboxCaption = document.getElementById('lightbox-caption');
    var lightboxClose = document.getElementById('lightbox-close');

    function closeLightbox() {
      if (!lightbox) return;
      lightbox.setAttribute('hidden', '');
      document.body.style.overflow = '';
    }

    if (lightbox && lightboxClose) {
      lightboxClose.addEventListener('click', closeLightbox);
      lightbox.addEventListener('click', function (e) {
        if (e.target === lightbox) closeLightbox();
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && !lightbox.hasAttribute('hidden')) {
          closeLightbox();
        }
      });
    }

    proseEl.querySelectorAll('img:not(.about-avatar)').forEach(function (img) {
      var alt = (img.getAttribute('alt') || '').trim();
      var parent = img.parentElement;
      if (alt && parent && parent.tagName === 'P' && parent.childNodes.length === 1) {
        var figure = document.createElement('figure');
        figure.className = 'img-figure';
        var caption = document.createElement('figcaption');
        caption.textContent = alt;
        parent.parentNode.insertBefore(figure, parent);
        figure.appendChild(img);
        figure.appendChild(caption);
        parent.remove();
      }

      if (lightbox && lightboxImg) {
        img.addEventListener('click', function () {
          lightboxImg.src = img.currentSrc || img.src;
          lightboxImg.alt = alt;
          if (lightboxCaption) lightboxCaption.textContent = alt;
          lightbox.removeAttribute('hidden');
          document.body.style.overflow = 'hidden';
        });
      }
    });
  }

  /* ------------------------------------------------------------------------
     Post Table of Contents (Desktop Sticky + Mobile Collapsible)
     ------------------------------------------------------------------------ */
  if (postContent) {
    var headings = Array.prototype.slice.call(postContent.querySelectorAll('h2, h3'));
    var usedIds = {};

    headings.forEach(function (h, idx) {
      var id = (h.id || '').trim();
      if (!id || usedIds[id]) {
        id = 'section-' + (idx + 1);
        h.id = id;
      }
      usedIds[id] = true;

      if (!h.querySelector('.heading-anchor')) {
        var anchor = document.createElement('a');
        anchor.href = '#' + id;
        anchor.className = 'heading-anchor';
        anchor.setAttribute('aria-label', '定位到此章节');
        anchor.textContent = '#';
        h.appendChild(anchor);
      }
    });

    if (headings.length >= 2) {
      var desktopAside = document.getElementById('post-toc-aside');
      var desktopNav = document.getElementById('desktop-toc-nav');
      var mobileToc = document.getElementById('mobile-toc');
      var mobileNavToc = document.getElementById('mobile-toc-nav');

      function populateToc(container, closeMobile) {
        if (!container) return [];
        var links = [];
        headings.forEach(function (h) {
          var a = document.createElement('a');
          a.href = '#' + h.id;
          a.className = 'toc-link' + (h.tagName === 'H3' ? ' is-sub' : '');
          // Strip trailing '#' from anchor text
          var clone = h.cloneNode(true);
          var anc = clone.querySelector('.heading-anchor');
          if (anc) anc.remove();
          a.textContent = clone.textContent.trim();
          if (closeMobile && mobileToc) {
            a.addEventListener('click', function () {
              mobileToc.removeAttribute('open');
            });
          }
          container.appendChild(a);
          links.push(a);
        });
        return links;
      }

      var desktopLinks = populateToc(desktopNav, false);
      populateToc(mobileNavToc, true);

      if (desktopAside) desktopAside.removeAttribute('hidden');
      if (mobileToc) mobileToc.removeAttribute('hidden');

      // ScrollSpy for desktop TOC
      if (desktopLinks.length && 'IntersectionObserver' in window) {
        var activeIdx = 0;
        var setActive = function (index) {
          desktopLinks.forEach(function (l, i) {
            l.classList.toggle('is-active', i === index);
          });
        };
        setActive(0);

        var observer = new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              var i = headings.indexOf(entry.target);
              if (i !== -1) {
                activeIdx = i;
                setActive(activeIdx);
              }
            }
          });
        }, { rootMargin: '-80px 0px -70% 0px', threshold: 0 });

        headings.forEach(function (h) {
          observer.observe(h);
        });
      }
    }
  }

  /* ------------------------------------------------------------------------
     Copy Article Link Button
     ------------------------------------------------------------------------ */
  var copyPostBtn = document.getElementById('copy-post-link');
  if (copyPostBtn) {
    copyPostBtn.addEventListener('click', function () {
      var url = window.location.href;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(function () {
          showToast('文章链接已复制到剪贴板');
        });
      } else {
        showToast(url);
      }
    });
  }

  /* ------------------------------------------------------------------------
     Archive Page: Instant Search, Category & Tag Filtering
     ------------------------------------------------------------------------ */
  var searchInput = document.getElementById('archive-search');
  var searchClear = document.getElementById('archive-search-clear');
  var filterRow = document.getElementById('category-filters');
  var archiveGroups = document.getElementById('archive-groups');

  if (archiveGroups && filterRow) {
    var activeCategory = 'all';
    var activeTag = '';
    var searchQuery = '';

    var items = Array.prototype.slice.call(archiveGroups.querySelectorAll('.archive-item'));
    var yearGroups = Array.prototype.slice.call(archiveGroups.querySelectorAll('.year-group'));
    var filterPills = Array.prototype.slice.call(filterRow.querySelectorAll('.filter-pill'));
    var activeFilterBar = document.getElementById('active-filter-bar');
    var activeFilterText = document.getElementById('active-filter-text');
    var resetBtn = document.getElementById('reset-filters');
    var emptyState = document.getElementById('archive-empty');
    var emptyResetBtn = document.getElementById('empty-reset-btn');

    function applyFilters() {
      var visibleTotal = 0;

      yearGroups.forEach(function (group) {
        var groupVisible = 0;
        var groupItems = group.querySelectorAll('.archive-item');
        groupItems.forEach(function (item) {
          var title = item.getAttribute('data-title') || '';
          var summary = item.getAttribute('data-summary') || '';
          var cats = (item.getAttribute('data-categories') || '').split('|').filter(Boolean);
          var tags = (item.getAttribute('data-tags') || '').split('|').filter(Boolean);

          var matchCat = activeCategory === 'all' || cats.some(function (c) {
            return c.toLowerCase() === activeCategory.toLowerCase();
          });
          var matchTag = !activeTag || tags.some(function (t) {
            return t.toLowerCase() === activeTag.toLowerCase();
          });
          var q = searchQuery.trim().toLowerCase();
          var matchQuery = !q ||
            title.indexOf(q) !== -1 ||
            summary.indexOf(q) !== -1 ||
            cats.join(' ').toLowerCase().indexOf(q) !== -1 ||
            tags.join(' ').toLowerCase().indexOf(q) !== -1;

          var show = matchCat && matchTag && matchQuery;
          if (show) {
            item.removeAttribute('hidden');
            groupVisible += 1;
            visibleTotal += 1;
          } else {
            item.setAttribute('hidden', '');
          }
        });

        if (groupVisible > 0) {
          group.removeAttribute('hidden');
          var cnt = group.querySelector('.year-count');
          if (cnt) cnt.textContent = groupVisible + ' 篇';
        } else {
          group.setAttribute('hidden', '');
        }
      });

      if (emptyState) {
        if (visibleTotal === 0) emptyState.removeAttribute('hidden');
        else emptyState.setAttribute('hidden', '');
      }

      if (searchClear && searchInput) {
        if (searchInput.value.length > 0) searchClear.removeAttribute('hidden');
        else searchClear.setAttribute('hidden', '');
      }

      if (activeFilterBar && activeFilterText) {
        var parts = [];
        if (activeCategory !== 'all') parts.push('分类：' + activeCategory);
        if (activeTag) parts.push('标签：#' + activeTag);
        if (searchQuery.trim()) parts.push('关键词：“' + searchQuery.trim() + '”');

        if (parts.length > 0) {
          activeFilterText.textContent = '当前筛选（' + parts.join(' · ') + '），共找到 ' + visibleTotal + ' 篇文章';
          activeFilterBar.removeAttribute('hidden');
        } else {
          activeFilterBar.setAttribute('hidden', '');
        }
      }
    }

    function setActiveCategory(cat) {
      activeCategory = cat || 'all';
      filterPills.forEach(function (pill) {
        var pillCat = pill.getAttribute('data-category');
        pill.classList.toggle('is-active', pillCat.toLowerCase() === activeCategory.toLowerCase());
      });
      applyFilters();
    }

    function resetAll() {
      activeCategory = 'all';
      activeTag = '';
      searchQuery = '';
      if (searchInput) searchInput.value = '';
      if (window.history && window.history.replaceState) {
        window.history.replaceState(null, '', window.location.pathname);
      }
      setActiveCategory('all');
    }

    filterPills.forEach(function (pill) {
      pill.addEventListener('click', function () {
        activeTag = '';
        setActiveCategory(pill.getAttribute('data-category'));
      });
    });

    if (searchInput) {
      searchInput.addEventListener('input', function () {
        searchQuery = searchInput.value;
        applyFilters();
      });

      document.addEventListener('keydown', function (e) {
        if (e.key === '/' && document.activeElement !== searchInput &&
            !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) {
          e.preventDefault();
          searchInput.focus();
        }
      });
    }

    if (searchClear && searchInput) {
      searchClear.addEventListener('click', function () {
        searchInput.value = '';
        searchQuery = '';
        applyFilters();
        searchInput.focus();
      });
    }

    if (resetBtn) resetBtn.addEventListener('click', resetAll);
    if (emptyResetBtn) emptyResetBtn.addEventListener('click', resetAll);

    // Hydrate initial filter from URL hash (#category) or query (?tag=...)
    try {
      var params = new URLSearchParams(window.location.search);
      var tagParam = params.get('tag');
      if (tagParam) activeTag = tagParam;

      var hashCat = window.location.hash ? decodeURIComponent(window.location.hash.slice(1)) : '';
      if (hashCat) {
        var matched = filterPills.some(function (p) {
          return p.getAttribute('data-category').toLowerCase() === hashCat.toLowerCase();
        });
        if (matched) activeCategory = hashCat;
      }
    } catch (e) {}

    setActiveCategory(activeCategory);
  }
})();
