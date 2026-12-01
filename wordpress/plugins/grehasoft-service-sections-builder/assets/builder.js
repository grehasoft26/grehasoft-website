(function () {
  'use strict';

  var LAYOUTS = {
    service_hero: { label: 'Service Hero', variants: ['split-visual', 'centred'], hasVisual: true },
    intro_split: { label: 'Intro Split', variants: ['visual-right', 'visual-left'], hasVisual: true },
    card_grid: { label: 'Card Grid', variants: ['icon', 'numbered', 'list', 'dark', 'bento', 'checklist', 'showcase'], hasVisual: true },
    media_features: { label: 'Media Features', variants: ['visual-left', 'visual-right', 'annotated', 'panel', 'compare'], hasVisual: true },
    text_band: { label: 'Text Band', variants: ['split', 'centred'], hasVisual: true },
    icon_grid: { label: 'Icon Grid', variants: ['5-col', '4-col', 'index'], hasVisual: false },
    process_steps: { label: 'Process Steps', variants: ['stepper', 'vertical'], hasVisual: false },
    tech_groups: { label: 'Tech Groups', variants: [], hasVisual: false },
    proof: { label: 'Proof & Experience', variants: [], hasVisual: false },
    location_band: { label: 'Location Band', variants: [], hasVisual: false },
    faq: { label: 'FAQ Accordion', variants: ['split', 'stacked'], hasVisual: false },
    final_cta: { label: 'Final CTA', variants: [], hasVisual: false },
    rich_text: { label: 'Rich Text', variants: [], hasVisual: false },
  };

  var BACKGROUNDS = ['white', 'tint', 'navy'];

  var ILLUSTRATIONS = [
    '',
    'website-design-hero',
    'website-workspace',
    'website-showcase',
    'responsive-devices',
    'seo-structure',
    'uiux-wireframe',
    'design-development',
    'redesign-before-after',
  ];

  var ICONS = [
    '',
    'Accessibility', 'ArrowRightLeft', 'BadgeCheck', 'Banknote', 'Briefcase', 'Building', 'Building2',
    'Check', 'CheckSquare', 'ClipboardList', 'Clock', 'Code2', 'Factory', 'FolderTree', 'Gauge',
    'Globe', 'GraduationCap', 'Handshake', 'Heading', 'Headset', 'Home', 'Landmark', 'Layers',
    'LayoutDashboard', 'LayoutGrid', 'LayoutTemplate', 'Link2', 'ListTree', 'MapPin', 'Menu',
    'Monitor', 'MonitorSmartphone', 'MousePointerClick', 'Network', 'Palette', 'PenTool', 'Plane',
    'RefreshCw', 'Rocket', 'Route', 'Search', 'SearchCheck', 'ShieldCheck', 'ShoppingCart',
    'Smartphone', 'Sparkles', 'Sprout', 'Stethoscope', 'Tag', 'Target', 'TrendingUp', 'Type',
    'Users', 'Wallet', 'Wrench', 'Zap',
  ];

  function createDefaultSection(layout) {
    var def = LAYOUTS[layout] || LAYOUTS.rich_text;
    var base = {
      acf_fc_layout: layout,
      section_settings: {
        background: layout === 'service_hero' || layout === 'final_cta' ? 'navy' : 'white',
      },
    };
    if (def.variants.length) base.section_settings.variant = def.variants[0];

    switch (layout) {
      case 'service_hero':
        base.h1 = '';
        base.subtitle = '';
        base.breadcrumb = [
          { title: 'Home', url: '/' },
          { title: 'Services', url: '/services' },
        ];
        break;
      case 'intro_split':
      case 'text_band':
      case 'rich_text':
        base.body = [''];
        break;
      case 'card_grid':
      case 'icon_grid':
        base.items = [{ title: '', text: '' }];
        break;
      case 'media_features':
        base.body = [''];
        base.items = [{ title: '', text: '' }];
        break;
      case 'process_steps':
        base.steps = [{ title: '', text: '' }];
        break;
      case 'tech_groups':
        base.groups = [{ title: '', text: '', chips: '' }];
        break;
      case 'proof':
        base.stat_value = '';
        base.stat_label = '';
        base.body = [''];
        base.points = [{ title: '', text: '' }];
        break;
      case 'location_band':
        base.body = [''];
        base.address = '';
        base.areas = '';
        break;
      case 'faq':
        base.include_in_schema = true;
        base.items = [{ question: '', answer: '' }];
        break;
      case 'final_cta':
        base.section_settings.heading = '';
        base.body = '';
        break;
    }
    return base;
  }

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function bodyToText(body) {
    if (Array.isArray(body)) return body.join('\n\n');
    return typeof body === 'string' ? body : '';
  }

  function textToBody(str) {
    var trimmed = (str || '').trim();
    if (!trimmed) return [];
    if (/<[a-z][\s\S]*>/i.test(trimmed)) return trimmed;
    return trimmed.split(/\n\s*\n/).map(function (p) { return p.trim(); }).filter(Boolean);
  }

  function validateSections(sections) {
    var errors = [];
    if (!Array.isArray(sections)) {
      return ['Sections data must be a JSON array.'];
    }
    sections.forEach(function (sec, idx) {
      var n = idx + 1;
      if (!sec || typeof sec !== 'object') {
        errors.push('Section #' + n + ' is not a valid object.');
        return;
      }
      var layout = sec.acf_fc_layout;
      if (!LAYOUTS[layout]) {
        errors.push('Section #' + n + ' has an unknown layout "' + (layout || '') + '".');
        return;
      }
      var s = sec.section_settings || {};
      if (layout === 'service_hero' && !(sec.h1 || '').trim()) {
        errors.push('Section #' + n + ' (Service Hero): H1 is required.');
      }
      if (layout === 'final_cta' && !(s.heading || '').trim()) {
        errors.push('Section #' + n + ' (Final CTA): Heading is required.');
      }
      if (
        (layout === 'intro_split' || layout === 'text_band' || layout === 'location_band' || layout === 'rich_text') &&
        !bodyToText(sec.body).trim()
      ) {
        errors.push('Section #' + n + ' (' + LAYOUTS[layout].label + '): Body content is required.');
      }
      if (layout === 'card_grid' || layout === 'media_features' || layout === 'icon_grid') {
        var validItems = (sec.items || []).filter(function (it) { return it && (it.title || '').trim(); });
        if (!validItems.length) {
          errors.push('Section #' + n + ' (' + LAYOUTS[layout].label + '): Add at least one item with a title.');
        }
      }
      if (layout === 'process_steps') {
        var validSteps = (sec.steps || []).filter(function (st) { return st && (st.title || '').trim(); });
        if (!validSteps.length) {
          errors.push('Section #' + n + ' (Process Steps): Add at least one step with a title.');
        }
      }
      if (layout === 'tech_groups') {
        var validGroups = (sec.groups || []).filter(function (g) { return g && (g.title || '').trim(); });
        if (!validGroups.length) {
          errors.push('Section #' + n + ' (Tech Groups): Add at least one group with a title.');
        }
      }
      if (layout === 'faq') {
        var validFaqs = (sec.items || []).filter(function (q) {
          return q && (q.question || '').trim() && (q.answer || '').trim();
        });
        if (!validFaqs.length) {
          errors.push('Section #' + n + ' (FAQ Accordion): Add at least one question with an answer.');
        }
      }
    });
    return errors;
  }

  function parseAndValidateImportJson(rawText) {
    var trimmed = typeof rawText === 'string' ? rawText.trim() : '';
    if (!trimmed) {
      return { ok: false, errors: ['The selected JSON file is empty.'] };
    }
    var parsed;
    try {
      parsed = JSON.parse(trimmed);
    } catch (err) {
      return { ok: false, errors: ['Invalid JSON syntax: ' + err.message] };
    }
    if (!Array.isArray(parsed)) {
      if (parsed && typeof parsed === 'object' && parsed.acf && typeof parsed.acf.service_sections_json === 'string') {
        return {
          ok: false,
          errors: [
            'Expected a top-level JSON array of sections, not an outer { "acf": ... } wrapper. Use the unwrapped *-import.json file.',
          ],
        };
      }
      return { ok: false, errors: ['Imported JSON must be a top-level array of service sections.'] };
    }
    var validationErrors = validateSections(parsed);
    if (validationErrors.length) {
      return { ok: false, errors: validationErrors };
    }
    return { ok: true, sections: parsed };
  }

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (k === 'className') node.className = attrs[k];
        else if (k === 'textContent') node.textContent = attrs[k];
        else if (k === 'value') node.value = attrs[k];
        else if (k === 'checked') node.checked = Boolean(attrs[k]);
        else if (k.indexOf('on') === 0 && typeof attrs[k] === 'function') {
          node.addEventListener(k.slice(2).toLowerCase(), attrs[k]);
        } else if (attrs[k] !== undefined && attrs[k] !== null) {
          node.setAttribute(k, String(attrs[k]));
        }
      });
    }
    if (children) {
      (Array.isArray(children) ? children : [children]).forEach(function (child) {
        if (!child) return;
        node.appendChild(typeof child === 'string' ? document.createTextNode(child) : child);
      });
    }
    return node;
  }

  function fieldWrap(labelText, control, helpText) {
    var items = [el('label', { textContent: labelText }), control];
    if (helpText) items.push(el('span', { className: 'gs-ssb-help', textContent: helpText }));
    return el('div', { className: 'gs-ssb-field' }, items);
  }

  function makeSelect(options, value, onChange) {
    var select = el('select', {
      onChange: function (e) { onChange(e.target.value); },
    });
    options.forEach(function (opt) {
      var val = typeof opt === 'string' ? opt : opt.value;
      var lbl = typeof opt === 'string' ? (opt || '— None —') : opt.label;
      var o = el('option', { value: val, textContent: lbl });
      if (val === (value || '')) o.selected = true;
      select.appendChild(o);
    });
    return select;
  }

  function init() {
    var root = document.getElementById('gs-ssb-root');
    var storage = document.getElementById('gs-ssb-storage');
    if (!root || !storage) return;

    var acfTextarea = document.querySelector('.gs-service-sections-json-field textarea, textarea[name*="field_gs_service_sections_json"]');
    var initialRaw = (storage.value || (acfTextarea ? acfTextarea.value : '') || '').trim();

    var state = {
      sections: [],
      collapsed: {},
      mode: 'visual', // 'visual' | 'raw'
      rawText: initialRaw || '[]',
      parseError: '',
      importErrors: [],
      importNotice: '',
      dragIndex: null,
    };

    if (initialRaw) {
      try {
        var parsed = JSON.parse(initialRaw);
        if (Array.isArray(parsed)) {
          state.sections = parsed;
          parsed.forEach(function (_, idx) { state.collapsed[idx] = true; });
        } else {
          state.parseError = 'Saved service_sections_json is not a JSON array. Fix it in Raw JSON mode.';
          state.mode = 'raw';
        }
      } catch (err) {
        state.parseError = 'Saved service_sections_json contains invalid JSON: ' + err.message;
        state.mode = 'raw';
      }
    }

    var uiContainer = el('div', { className: 'gs-ssb-app' });
    root.appendChild(uiContainer);

    function syncStorage() {
      var serialized = state.mode === 'raw'
        ? state.rawText.trim()
        : (state.sections.length ? JSON.stringify(state.sections, null, 2) : '');
      if (state.mode !== 'raw') {
        state.rawText = serialized || '[]';
      }
      storage.value = serialized;
      if (acfTextarea) acfTextarea.value = serialized;
    }

    function handleImportFile(file) {
      if (!file) return;
      if (typeof window.FileReader !== 'function') {
        state.importNotice = '';
        state.importErrors = ['Your browser does not support the File API required to import JSON files.'];
        render();
        return;
      }
      var reader = new window.FileReader();
      reader.onload = function (event) {
        var text = event && event.target ? event.target.result : '';
        var result = parseAndValidateImportJson(text);
        if (!result.ok) {
          state.importNotice = '';
          state.importErrors = result.errors;
          render();
          return;
        }
        state.sections = result.sections;
        state.collapsed = {};
        result.sections.forEach(function (_, idx) { state.collapsed[idx] = true; });
        state.rawText = JSON.stringify(result.sections, null, 2);
        state.parseError = '';
        state.importErrors = [];
        state.mode = 'visual';
        var count = result.sections.length;
        state.importNotice =
          'Imported ' + count + ' section' + (count === 1 ? '' : 's') +
          ' from "' + file.name + '". Review the sections below and click Update to save.';
        syncStorage();
        render();
      };
      reader.onerror = function () {
        state.importNotice = '';
        state.importErrors = ['Failed to read "' + file.name + '". Please try again.'];
        render();
      };
      reader.readAsText(file, 'UTF-8');
    }

    function openMediaLibrary(onSelect) {
      if (!window.wp || !window.wp.media) {
        window.alert('WordPress Media Library is unavailable on this screen.');
        return;
      }
      var frame = window.wp.media({
        title: 'Select Section Image',
        button: { text: 'Use Image' },
        library: { type: 'image' },
        multiple: false,
      });
      frame.on('select', function () {
        var selection = frame.state().get('selection').first();
        if (!selection) return;
        var attachment = selection.toJSON();
        var fullSize = attachment.sizes && attachment.sizes.full ? attachment.sizes.full : null;
        var width = Number(attachment.width || (fullSize && fullSize.width)) || undefined;
        var height = Number(attachment.height || (fullSize && fullSize.height)) || undefined;
        var img = {
          url: attachment.url || '',
          alt: attachment.alt || attachment.title || '',
        };
        if (width) img.width = width;
        if (height) img.height = height;
        onSelect(img);
      });
      frame.open();
    }

    function renderVisualField(sec) {
      var v = sec.visual && typeof sec.visual === 'object' ? sec.visual : null;
      var hasIllustration = Boolean(v && Object.prototype.hasOwnProperty.call(v, 'illustration'));
      var hasImage = Boolean(v && Object.prototype.hasOwnProperty.call(v, 'url'));
      var kind = hasIllustration ? 'illustration' : hasImage ? 'image' : 'none';
      var visualObj = v || {};
      var wrap = el('fieldset', { className: 'gs-ssb-fieldset' }, [el('legend', { textContent: 'Visual (Image or Built-In Illustration)' })]);

      wrap.appendChild(
        fieldWrap(
          'Visual Type',
          makeSelect(
            [
              { value: 'none', label: 'None' },
              { value: 'image', label: 'WordPress Media Image' },
              { value: 'illustration', label: 'Built-In Illustration' },
            ],
            kind,
            function (nextKind) {
              if (nextKind === 'none') {
                delete sec.visual;
              } else if (nextKind === 'image') {
                sec.visual = hasImage
                  ? Object.assign({ url: '', alt: '' }, visualObj)
                  : { url: '', alt: '' };
              } else {
                sec.visual = hasIllustration
                  ? Object.assign({ illustration: 'website-workspace', label: '' }, visualObj)
                  : { illustration: 'website-workspace', label: '' };
              }
              syncStorage();
              render();
            }
          )
        )
      );

      if (kind === 'image') {
        var btnRow = el('div', { className: 'gs-ssb-toolbar-group' }, [
          el('button', {
            type: 'button',
            className: 'button button-secondary',
            textContent: visualObj.url ? 'Change Image' : 'Select Image from Media Library',
            onClick: function () {
              openMediaLibrary(function (img) {
                sec.visual = img;
                syncStorage();
                render();
              });
            },
          }),
          visualObj.url
            ? el('button', {
                type: 'button',
                className: 'button gs-ssb-btn-danger',
                textContent: 'Remove Image',
                onClick: function () {
                  sec.visual = { url: '', alt: '' };
                  syncStorage();
                  render();
                },
              })
            : null,
        ]);
        wrap.appendChild(btnRow);

        if (visualObj.url) {
          wrap.appendChild(
            el('div', { className: 'gs-ssb-media-preview' }, [
              el('img', { src: visualObj.url, alt: visualObj.alt || '' }),
              el('div', {}, [
                el('div', { textContent: visualObj.url }),
                el('span', {
                  className: 'gs-ssb-help',
                  textContent: (visualObj.width && visualObj.height) ? (visualObj.width + ' × ' + visualObj.height + 'px') : 'WordPress Media Image',
                }),
              ]),
            ])
          );
        } else {
          wrap.appendChild(
            el('p', {
              className: 'gs-ssb-media-empty',
              textContent: 'No image selected yet. Click "Select Image from Media Library" to choose or upload an image.',
            })
          );
        }

        wrap.appendChild(
          fieldWrap(
            'Alt Text',
            el('input', {
              type: 'text',
              value: visualObj.alt || '',
              placeholder: 'Descriptive alt text for accessibility',
              onInput: function (e) {
                sec.visual = Object.assign({}, sec.visual, { alt: e.target.value });
                syncStorage();
              },
            })
          )
        );
      } else if (kind === 'illustration') {
        wrap.appendChild(
          el('div', { className: 'gs-ssb-grid' }, [
            fieldWrap(
              'Illustration Key',
              makeSelect(ILLUSTRATIONS, visualObj.illustration || '', function (val) {
                sec.visual = { illustration: val, label: (sec.visual && sec.visual.label) || '' };
                syncStorage();
              })
            ),
            fieldWrap(
              'Accessible Label',
              el('input', {
                type: 'text',
                value: visualObj.label || '',
                placeholder: 'Short description for screen readers',
                onInput: function (e) {
                  sec.visual = Object.assign({}, sec.visual, { label: e.target.value });
                  syncStorage();
                },
              })
            ),
          ])
        );
      }
      return wrap;
    }

    function renderRepeater(label, list, setList, fields, newRowFactory) {
      var wrap = el('fieldset', { className: 'gs-ssb-fieldset' }, [el('legend', { textContent: label + ' (' + list.length + ')' })]);
      var rowsEl = el('div', { className: 'gs-ssb-repeater' });

      list.forEach(function (row, rIdx) {
        var rowCard = el('div', { className: 'gs-ssb-repeater-row' });
        rowCard.appendChild(
          el('div', { className: 'gs-ssb-repeater-row-header' }, [
            el('span', { textContent: '#' + (rIdx + 1) }),
            el('div', { className: 'gs-ssb-toolbar-group' }, [
              el('button', {
                type: 'button',
                className: 'button button-small',
                textContent: '↑',
                disabled: rIdx === 0 ? 'disabled' : null,
                onClick: function () {
                  if (rIdx === 0) return;
                  var copy = list.slice();
                  var tmp = copy[rIdx - 1];
                  copy[rIdx - 1] = copy[rIdx];
                  copy[rIdx] = tmp;
                  setList(copy);
                  syncStorage();
                  render();
                },
              }),
              el('button', {
                type: 'button',
                className: 'button button-small',
                textContent: '↓',
                disabled: rIdx === list.length - 1 ? 'disabled' : null,
                onClick: function () {
                  if (rIdx >= list.length - 1) return;
                  var copy = list.slice();
                  var tmp = copy[rIdx + 1];
                  copy[rIdx + 1] = copy[rIdx];
                  copy[rIdx] = tmp;
                  setList(copy);
                  syncStorage();
                  render();
                },
              }),
              el('button', {
                type: 'button',
                className: 'button button-small gs-ssb-btn-danger',
                textContent: 'Remove',
                onClick: function () {
                  var copy = list.slice();
                  copy.splice(rIdx, 1);
                  setList(copy);
                  syncStorage();
                  render();
                },
              }),
            ]),
          ])
        );

        var grid = el('div', { className: 'gs-ssb-grid' });
        fields.forEach(function (f) {
          var control;
          if (f.type === 'icon') {
            control = makeSelect(ICONS, row[f.key] || '', function (val) {
              if (val) row[f.key] = val;
              else delete row[f.key];
              syncStorage();
            });
          } else if (f.type === 'textarea') {
            control = el('textarea', {
              rows: 3,
              value: row[f.key] || '',
              placeholder: f.placeholder || '',
              onInput: function (e) {
                row[f.key] = e.target.value;
                syncStorage();
              },
            });
          } else {
            control = el('input', {
              type: 'text',
              value: row[f.key] || '',
              placeholder: f.placeholder || '',
              onInput: function (e) {
                row[f.key] = e.target.value;
                syncStorage();
              },
            });
          }
          grid.appendChild(fieldWrap(f.label, control, f.help));
        });
        rowCard.appendChild(grid);
        rowsEl.appendChild(rowCard);
      });

      wrap.appendChild(rowsEl);
      wrap.appendChild(
        el('button', {
          type: 'button',
          className: 'button button-secondary',
          textContent: '+ Add ' + label.replace(/s$/, ''),
          onClick: function () {
            var copy = list.slice();
            copy.push(newRowFactory());
            setList(copy);
            syncStorage();
            render();
          },
        })
      );
      return wrap;
    }

    function renderSharedSettings(sec) {
      if (!sec.section_settings) sec.section_settings = { background: 'white' };
      var s = sec.section_settings;
      var def = LAYOUTS[sec.acf_fc_layout] || { variants: [] };

      var fs = el('fieldset', { className: 'gs-ssb-fieldset' }, [el('legend', { textContent: 'Section Settings' })]);
      var grid = el('div', { className: 'gs-ssb-grid' });

      grid.appendChild(
        fieldWrap(
          'Anchor ID (section_id)',
          el('input', {
            type: 'text',
            value: s.section_id || '',
            placeholder: 'e.g. website-design-process',
            onInput: function (e) {
              if (e.target.value.trim()) s.section_id = e.target.value.trim();
              else delete s.section_id;
              syncStorage();
            },
          })
        )
      );

      grid.appendChild(
        fieldWrap(
          'Eyebrow',
          el('input', {
            type: 'text',
            value: s.eyebrow || '',
            onInput: function (e) {
              if (e.target.value.trim()) s.eyebrow = e.target.value;
              else delete s.eyebrow;
              syncStorage();
            },
          })
        )
      );

      grid.appendChild(
        fieldWrap(
          'Background',
          makeSelect(BACKGROUNDS, s.background || 'white', function (val) {
            s.background = val;
            syncStorage();
          })
        )
      );

      if (def.variants.length) {
        grid.appendChild(
          fieldWrap(
            'Variant',
            makeSelect(def.variants, s.variant || def.variants[0], function (val) {
              s.variant = val;
              syncStorage();
            })
          )
        );
      }

      fs.appendChild(grid);

      fs.appendChild(
        fieldWrap(
          'Heading (H2)',
          el('input', {
            type: 'text',
            value: s.heading || '',
            onInput: function (e) {
              if (e.target.value) s.heading = e.target.value;
              else delete s.heading;
              syncStorage();
            },
          })
        )
      );

      fs.appendChild(
        fieldWrap(
          'Intro Text',
          el('textarea', {
            rows: 2,
            value: s.intro || '',
            onInput: function (e) {
              if (e.target.value) s.intro = e.target.value;
              else delete s.intro;
              syncStorage();
            },
          })
        )
      );

      // Primary & Secondary CTAs
      var ctaGrid = el('div', { className: 'gs-ssb-grid' }, [
        fieldWrap(
          'Primary CTA Label',
          el('input', {
            type: 'text',
            value: (s.cta && s.cta.title) || '',
            placeholder: 'e.g. Discuss Your Project',
            onInput: function (e) {
              var url = (s.cta && s.cta.url) || '';
              if (e.target.value || url) s.cta = { title: e.target.value, url: url };
              else delete s.cta;
              syncStorage();
            },
          })
        ),
        fieldWrap(
          'Primary CTA URL',
          el('input', {
            type: 'text',
            value: (s.cta && s.cta.url) || '',
            placeholder: '/contact-us',
            onInput: function (e) {
              var title = (s.cta && s.cta.title) || '';
              if (title || e.target.value) s.cta = { title: title, url: e.target.value };
              else delete s.cta;
              syncStorage();
            },
          })
        ),
        fieldWrap(
          'Secondary CTA Label',
          el('input', {
            type: 'text',
            value: (s.cta_secondary && s.cta_secondary.title) || '',
            onInput: function (e) {
              var url = (s.cta_secondary && s.cta_secondary.url) || '';
              if (e.target.value || url) s.cta_secondary = { title: e.target.value, url: url };
              else delete s.cta_secondary;
              syncStorage();
            },
          })
        ),
        fieldWrap(
          'Secondary CTA URL',
          el('input', {
            type: 'text',
            value: (s.cta_secondary && s.cta_secondary.url) || '',
            placeholder: '/portfolio',
            onInput: function (e) {
              var title = (s.cta_secondary && s.cta_secondary.title) || '';
              if (title || e.target.value) s.cta_secondary = { title: title, url: e.target.value };
              else delete s.cta_secondary;
              syncStorage();
            },
          })
        ),
      ]);
      fs.appendChild(ctaGrid);
      return fs;
    }

    function renderLayoutFields(sec) {
      var frag = document.createDocumentFragment();
      var layout = sec.acf_fc_layout;

      if (layout === 'service_hero') {
        frag.appendChild(
          fieldWrap(
            'H1 Heading (Required)',
            el('input', {
              type: 'text',
              value: sec.h1 || '',
              onInput: function (e) { sec.h1 = e.target.value; syncStorage(); },
            })
          )
        );
        frag.appendChild(
          fieldWrap(
            'Subtitle',
            el('textarea', {
              rows: 2,
              value: sec.subtitle || '',
              onInput: function (e) { sec.subtitle = e.target.value; syncStorage(); },
            })
          )
        );
        frag.appendChild(
          renderRepeater(
            'Breadcrumb Links',
            sec.breadcrumb || [],
            function (next) { sec.breadcrumb = next; },
            [
              { key: 'title', label: 'Label' },
              { key: 'url', label: 'URL', placeholder: '/services' },
            ],
            function () { return { title: '', url: '' }; }
          )
        );
      }

      if (
        layout === 'intro_split' ||
        layout === 'media_features' ||
        layout === 'text_band' ||
        layout === 'proof' ||
        layout === 'location_band' ||
        layout === 'rich_text'
      ) {
        frag.appendChild(
          fieldWrap(
            'Body Content (Separate paragraphs with a blank line, or enter safe HTML)',
            el('textarea', {
              rows: 5,
              value: bodyToText(sec.body),
              onInput: function (e) {
                sec.body = textToBody(e.target.value);
                syncStorage();
              },
            })
          )
        );
      }

      if (layout === 'final_cta') {
        frag.appendChild(
          fieldWrap(
            'Supporting Body Paragraph',
            el('textarea', {
              rows: 3,
              value: typeof sec.body === 'string' ? sec.body : '',
              onInput: function (e) { sec.body = e.target.value; syncStorage(); },
            })
          )
        );
      }

      if (LAYOUTS[layout] && LAYOUTS[layout].hasVisual) {
        frag.appendChild(renderVisualField(sec));
      }

      if (layout === 'card_grid' || layout === 'media_features' || layout === 'icon_grid') {
        frag.appendChild(
          renderRepeater(
            'Items',
            sec.items || [],
            function (next) { sec.items = next; },
            [
              { key: 'icon', label: 'Icon', type: 'icon' },
              { key: 'title', label: 'Title' },
              { key: 'text', label: 'Description', type: 'textarea' },
            ],
            function () { return { title: '', text: '' }; }
          )
        );
      }

      if (layout === 'process_steps') {
        frag.appendChild(
          renderRepeater(
            'Steps',
            sec.steps || [],
            function (next) { sec.steps = next; },
            [
              { key: 'icon', label: 'Icon (Optional)', type: 'icon' },
              { key: 'title', label: 'Step Title' },
              { key: 'text', label: 'Step Description', type: 'textarea' },
            ],
            function () { return { title: '', text: '' }; }
          )
        );
      }

      if (layout === 'tech_groups') {
        frag.appendChild(
          renderRepeater(
            'Technology Groups',
            sec.groups || [],
            function (next) { sec.groups = next; },
            [
              { key: 'icon', label: 'Icon', type: 'icon' },
              { key: 'title', label: 'Group Title' },
              { key: 'text', label: 'Description', type: 'textarea' },
              { key: 'chips', label: 'Chips (comma-separated)', placeholder: 'HTML5, CSS3, React, Next.js' },
            ],
            function () { return { title: '', text: '', chips: '' }; }
          )
        );
      }

      if (layout === 'proof') {
        frag.appendChild(
          el('div', { className: 'gs-ssb-grid' }, [
            fieldWrap(
              'Stat Value',
              el('input', {
                type: 'text',
                value: sec.stat_value || '',
                placeholder: '10+',
                onInput: function (e) { sec.stat_value = e.target.value; syncStorage(); },
              })
            ),
            fieldWrap(
              'Stat Label',
              el('input', {
                type: 'text',
                value: sec.stat_label || '',
                placeholder: 'Years of experience',
                onInput: function (e) { sec.stat_label = e.target.value; syncStorage(); },
              })
            ),
          ])
        );
        frag.appendChild(
          renderRepeater(
            'Proof Points',
            sec.points || [],
            function (next) { sec.points = next; },
            [
              { key: 'icon', label: 'Icon', type: 'icon' },
              { key: 'title', label: 'Title' },
              { key: 'text', label: 'Description', type: 'textarea' },
            ],
            function () { return { title: '', text: '' }; }
          )
        );
      }

      if (layout === 'location_band') {
        frag.appendChild(
          el('div', { className: 'gs-ssb-grid' }, [
            fieldWrap(
              'Office Address',
              el('input', {
                type: 'text',
                value: sec.address || '',
                placeholder: 'Infopark Phase 1, Kakkanad, Kochi, Kerala',
                onInput: function (e) { sec.address = e.target.value; syncStorage(); },
              })
            ),
            fieldWrap(
              'Service Areas (comma-separated)',
              el('input', {
                type: 'text',
                value: sec.areas || '',
                placeholder: 'Kochi, Kakkanad, Ernakulam, Kerala, India',
                onInput: function (e) { sec.areas = e.target.value; syncStorage(); },
              })
            ),
          ])
        );
      }

      if (layout === 'faq') {
        var checkLabel = el('label', { style: 'display:flex;align-items:center;gap:6px;margin-bottom:10px;' }, [
          el('input', {
            type: 'checkbox',
            checked: sec.include_in_schema !== false,
            onChange: function (e) {
              sec.include_in_schema = Boolean(e.target.checked);
              syncStorage();
            },
          }),
          'Include FAQ items in FAQPage JSON-LD schema',
        ]);
        frag.appendChild(checkLabel);
        frag.appendChild(
          renderRepeater(
            'FAQ Items',
            sec.items || [],
            function (next) { sec.items = next; },
            [
              { key: 'question', label: 'Question' },
              { key: 'answer', label: 'Answer', type: 'textarea' },
            ],
            function () { return { question: '', answer: '' }; }
          )
        );
      }

      return frag;
    }

    function render() {
      uiContainer.innerHTML = '';

      // Top toolbar
      var layoutPicker = makeSelect(
        Object.keys(LAYOUTS).map(function (k) { return { value: k, label: LAYOUTS[k].label + ' (' + k + ')' }; }),
        'card_grid',
        function () {}
      );

      var fileInput = el('input', {
        type: 'file',
        accept: '.json,application/json',
        className: 'gs-ssb-file-input',
        onChange: function (e) {
          var files = e.target && e.target.files;
          if (files && files[0]) {
            handleImportFile(files[0]);
          }
          e.target.value = '';
        },
      });

      var toolbar = el('div', { className: 'gs-ssb-toolbar' }, [
        el('div', { className: 'gs-ssb-toolbar-group' }, [
          layoutPicker,
          el('button', {
            type: 'button',
            className: 'button button-primary',
            textContent: '+ Add Section',
            onClick: function () {
              var newSec = createDefaultSection(layoutPicker.value);
              state.sections.push(newSec);
              state.collapsed[state.sections.length - 1] = false;
              state.mode = 'visual';
              state.importErrors = [];
              state.importNotice = '';
              syncStorage();
              render();
            },
          }),
        ]),
        el('div', { className: 'gs-ssb-toolbar-group' }, [
          fileInput,
          el('button', {
            type: 'button',
            className: 'button',
            textContent: 'Import JSON File',
            onClick: function () {
              fileInput.click();
            },
          }),
          el('button', {
            type: 'button',
            className: 'button',
            textContent: 'Expand All',
            onClick: function () {
              state.sections.forEach(function (_, i) { state.collapsed[i] = false; });
              render();
            },
          }),
          el('button', {
            type: 'button',
            className: 'button',
            textContent: 'Collapse All',
            onClick: function () {
              state.sections.forEach(function (_, i) { state.collapsed[i] = true; });
              render();
            },
          }),
          el('button', {
            type: 'button',
            className: 'button',
            textContent: state.mode === 'visual' ? 'Advanced: Raw JSON' : 'Back to Visual Builder',
            onClick: function () {
              state.importErrors = [];
              state.importNotice = '';
              if (state.mode === 'visual') {
                state.rawText = JSON.stringify(state.sections, null, 2);
                state.parseError = '';
                state.mode = 'raw';
              } else {
                try {
                  var next = state.rawText.trim() ? JSON.parse(state.rawText) : [];
                  if (!Array.isArray(next)) throw new Error('Root JSON value must be an array.');
                  state.sections = next;
                  state.parseError = '';
                  state.mode = 'visual';
                } catch (err) {
                  state.parseError = 'Invalid JSON: ' + err.message;
                }
              }
              syncStorage();
              render();
            },
          }),
        ]),
      ]);
      uiContainer.appendChild(toolbar);

      // Import success notice
      if (state.importNotice) {
        uiContainer.appendChild(
          el('div', { className: 'gs-ssb-success', role: 'status' }, [
            el('strong', { textContent: 'Import successful: ' }),
            state.importNotice,
          ])
        );
      }

      // Validation errors banner
      var errors = state.importErrors.length
        ? state.importErrors
        : state.parseError
          ? [state.parseError]
          : validateSections(state.sections);
      if (errors.length) {
        uiContainer.appendChild(
          el('div', { className: 'gs-ssb-errors', role: 'alert' }, [
            el('strong', { textContent: 'Please review the following issues:' }),
            el('ul', {}, errors.map(function (msg) { return el('li', { textContent: msg }); })),
          ])
        );
      }

      // Raw JSON mode
      if (state.mode === 'raw') {
        uiContainer.appendChild(
          el('div', { className: 'gs-ssb-raw-wrap' }, [
            el('textarea', {
              className: 'gs-ssb-raw-textarea',
              value: state.rawText,
              onInput: function (e) {
                state.rawText = e.target.value;
                syncStorage();
              },
            }),
            el('div', { className: 'gs-ssb-toolbar-group' }, [
              el('button', {
                type: 'button',
                className: 'button button-primary',
                textContent: 'Apply JSON to Visual Builder',
                onClick: function () {
                  try {
                    var parsed = state.rawText.trim() ? JSON.parse(state.rawText) : [];
                    if (!Array.isArray(parsed)) throw new Error('JSON must be an array of sections.');
                    state.sections = parsed;
                    state.parseError = '';
                    state.mode = 'visual';
                    syncStorage();
                    render();
                  } catch (err) {
                    state.parseError = 'Invalid JSON: ' + err.message;
                    render();
                  }
                },
              }),
            ]),
          ])
        );
        return;
      }

      // Visual section cards list
      if (!state.sections.length) {
        uiContainer.appendChild(
          el('div', { className: 'gs-ssb-empty', textContent: 'No service sections added yet. Choose a layout above and click "+ Add Section".' })
        );
        return;
      }

      var listEl = el('div', { className: 'gs-ssb-list' });
      state.sections.forEach(function (sec, idx) {
        var layout = sec.acf_fc_layout || 'unknown';
        var def = LAYOUTS[layout] || { label: layout };
        var isCollapsed = Boolean(state.collapsed[idx]);
        var previewHeading = (sec.section_settings && sec.section_settings.heading) || sec.h1 || '(Untitled section)';

        var card = el('div', {
          className: 'gs-ssb-card' + (isCollapsed ? ' is-collapsed' : ''),
          draggable: 'true',
          onDragstart: function () { state.dragIndex = idx; },
          onDragover: function (e) { e.preventDefault(); card.classList.add('is-drag-over'); },
          onDragleave: function () { card.classList.remove('is-drag-over'); },
          onDrop: function (e) {
            e.preventDefault();
            card.classList.remove('is-drag-over');
            if (state.dragIndex === null || state.dragIndex === idx) return;
            var moved = state.sections.splice(state.dragIndex, 1)[0];
            state.sections.splice(idx, 0, moved);
            state.dragIndex = null;
            syncStorage();
            render();
          },
        });

        var header = el('div', { className: 'gs-ssb-card-header' }, [
          el('div', { className: 'gs-ssb-card-title' }, [
            el('span', { className: 'gs-ssb-index', textContent: String(idx + 1).padStart(2, '0') }),
            el('span', { className: 'gs-ssb-badge', textContent: def.label }),
            el('span', { className: 'gs-ssb-heading-preview', textContent: previewHeading }),
          ]),
          el('div', { className: 'gs-ssb-card-actions' }, [
            el('button', {
              type: 'button',
              className: 'button button-small',
              textContent: isCollapsed ? 'Expand' : 'Collapse',
              onClick: function () {
                state.collapsed[idx] = !state.collapsed[idx];
                render();
              },
            }),
            el('button', {
              type: 'button',
              className: 'button button-small',
              textContent: '↑',
              title: 'Move Up',
              disabled: idx === 0 ? 'disabled' : null,
              onClick: function () {
                if (idx === 0) return;
                var tmp = state.sections[idx - 1];
                state.sections[idx - 1] = state.sections[idx];
                state.sections[idx] = tmp;
                syncStorage();
                render();
              },
            }),
            el('button', {
              type: 'button',
              className: 'button button-small',
              textContent: '↓',
              title: 'Move Down',
              disabled: idx === state.sections.length - 1 ? 'disabled' : null,
              onClick: function () {
                if (idx >= state.sections.length - 1) return;
                var tmp = state.sections[idx + 1];
                state.sections[idx + 1] = state.sections[idx];
                state.sections[idx] = tmp;
                syncStorage();
                render();
              },
            }),
            el('button', {
              type: 'button',
              className: 'button button-small',
              textContent: 'Duplicate',
              onClick: function () {
                state.sections.splice(idx + 1, 0, clone(sec));
                state.collapsed[idx + 1] = false;
                syncStorage();
                render();
              },
            }),
            el('button', {
              type: 'button',
              className: 'button button-small gs-ssb-btn-danger',
              textContent: 'Remove',
              onClick: function () {
                if (!window.confirm('Remove section #' + (idx + 1) + ' ("' + previewHeading + '")?')) return;
                state.sections.splice(idx, 1);
                syncStorage();
                render();
              },
            }),
          ]),
        ]);

        var body = el('div', { className: 'gs-ssb-card-body' }, [
          renderSharedSettings(sec),
          renderLayoutFields(sec),
        ]);

        card.appendChild(header);
        card.appendChild(body);
        listEl.appendChild(card);
      });

      uiContainer.appendChild(listEl);
    }

    // Validate before WordPress form submit
    var postForm = document.getElementById('post');
    if (postForm) {
      postForm.addEventListener('submit', function (e) {
        syncStorage();
        if (state.mode === 'raw' && state.rawText.trim()) {
          try {
            var parsed = JSON.parse(state.rawText);
            if (!Array.isArray(parsed)) throw new Error('JSON must be an array.');
          } catch (err) {
            state.parseError = 'Cannot save: ' + err.message;
            render();
            e.preventDefault();
          }
        }
      });
    }

    syncStorage();
    render();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
