import {
  AllCommunityModule,
  ModuleRegistry,
  iconOverrides,
  themeQuartz,
  type GridOptions,
} from 'ag-grid-community';
import { AG_GRID_LOCALE_AR } from './ag-grid-locale-ar';

ModuleRegistry.registerModules([AllCommunityModule]);

const bootstrapIcons = iconOverrides({
  type: 'font',
  family: 'bootstrap-icons',
  icons: {
    asc: '\uf235',
    desc: '\uf229',
    aasc: '\uf235',
    adesc: '\uf229',
    up: '\uf148',
    down: '\uf128',
    'small-up': '\uf286',
    'small-down': '\uf282',
    none: '\uf127',
    filter: '\uf3e1',
    first: '\uf27f',
    previous: '\uf284',
    next: '\uf285',
    last: '\uf280',
    left: '\uf284',
    right: '\uf285',
    'small-left': '\uf284',
    'small-right': '\uf285',
    menu: '\uf5d3',
    'menu-alt': '\uf5d3',
    'chevron-down': '\uf282',
    'chevron-up': '\uf286',
    'chevron-left': '\uf284',
    'chevron-right': '\uf285',
    search: '\uf52a',
    cancel: '\uf659',
    cross: '\uf659',
  },
});

export const basaltGridTheme = themeQuartz
  .withParams({
    browserColorScheme: 'light',
    fontFamily: "'Cairo', 'Segoe UI', Tahoma, sans-serif",
    fontSize: 14,
    headerFontSize: 14,
    headerFontWeight: 600,
    accentColor: '#6d3fe0',
    backgroundColor: '#ffffff',
    foregroundColor: '#191430',
    chromeBackgroundColor: '#ffffff',
    headerBackgroundColor: '#f3f1fb',
    headerTextColor: '#191430',
    borderColor: 'rgba(38, 28, 70, 0.09)',
    oddRowBackgroundColor: '#faf9fd',
    rowHoverColor: '#f3f1fb',
    selectedRowBackgroundColor: 'rgba(109, 63, 224, 0.12)',
    borderRadius: 10,
    wrapperBorderRadius: 12,
    rangeSelectionBorderColor: 'transparent',
    rangeSelectionBorderWidth: 0,
  })
  .withPart(bootstrapIcons);

export function basaltGridOptions<T>(overrides: GridOptions<T> = {}): GridOptions<T> {
  const { localeText, defaultColDef, ...rest } = overrides;
  return {
    theme: basaltGridTheme,
    enableRtl: true,
    pagination: true,
    paginationPageSize: 8,
    paginationPageSizeSelector: [8, 12, 20],
    animateRows: true,
    suppressCellFocus: true,
    ...rest,
    defaultColDef: {
      sortable: true,
      filter: true,
      resizable: true,
      ...defaultColDef,
    },
    localeText: {
      ...AG_GRID_LOCALE_AR,
      ...localeText,
    },
  };
}
