/**
 * © Copyright IBM Corporation 2026. All Rights Reserved.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *      http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

const { getClient } = require('../testDataProviders.js');
const {
  PagerType,
  Pagination,
} = require('../../../../cloudant/features/pagination/pagination.ts');
const {
  IndexInfoPageIterator,
} = require('../../../../cloudant/features/pagination/indexInfoPageIterator.ts');
const { DEFAULT_PAGE_SIZE } = require('./paginationTestHelper.ts');

const mockClient = getClient();

function makeResult(bookmark) {
  return {
    result: {
      bookmark,
      totalRows: 10,
      searchIndexes: [],
      viewIndexes: [],
    },
  };
}

// The iterator mutates a single params object between requests, so record a
// copy of the params for each call to be able to assert what each request sent.
function mockResponses(...bookmarks) {
  const functionMock = jest.spyOn(mockClient, 'postIndexInfo');
  const calls = [];
  bookmarks.forEach((bookmark) => {
    functionMock.mockImplementationOnce((params) => {
      calls.push({ ...params });
      return makeResult(bookmark);
    });
  });
  return { functionMock, calls };
}

function newPagination(params) {
  return Pagination.newPagination(mockClient, PagerType.POST_INDEX_INFO, {
    db: 'example-database',
    ...params,
  });
}

describe('IndexInfoPageIterator tests', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('test default page size', () => {
    const iterator = new IndexInfoPageIterator(mockClient, {
      db: 'example-database',
    });
    expect(iterator.pageSize).toBe(DEFAULT_PAGE_SIZE);
  });

  it('test limit page size', () => {
    const iterator = new IndexInfoPageIterator(mockClient, {
      db: 'example-database',
      limit: 42,
    });
    expect(iterator.pageSize).toBe(42);
  });

  it('test pages follow bookmark as startKey', async () => {
    const { functionMock, calls } = mockResponses('ddoc2', 'ddoc4', null);
    const pages = [];
    // eslint-disable-next-line no-restricted-syntax
    for await (const page of newPagination({ limit: 2 }).pages()) {
      pages.push(page);
    }
    expect(pages).toHaveLength(3);
    pages.forEach((page) => expect(page).toHaveLength(1));
    expect(pages[0][0].bookmark).toBe('ddoc2');
    expect(functionMock).toHaveBeenCalledTimes(3);
    expect(calls[0].startKey).toBeUndefined();
    expect(calls[1].startKey).toBe('ddoc2');
    expect(calls[2].startKey).toBe('ddoc4');
    // limit is the page size, there is no n+1
    calls.forEach((call) => {
      expect(call.limit).toBe(2);
      expect(call.db).toBe('example-database');
    });
  });

  it.each([null, undefined, ''])(
    'test bookmark %p ends pagination',
    async (bookmark) => {
      const { functionMock } = mockResponses(bookmark);
      const pager = newPagination({}).pager();
      expect(pager.hasNext()).toBe(true);
      const page = await pager.getNext();
      expect(page).toHaveLength(1);
      expect(pager.hasNext()).toBe(false);
      expect(functionMock).toHaveBeenCalledTimes(1);
    }
  );

  it('test default limit is sent', async () => {
    const { calls } = mockResponses(null);
    await newPagination({}).pager().getAll();
    expect(calls[0].limit).toBe(DEFAULT_PAGE_SIZE);
  });

  it('test getAll', async () => {
    mockResponses('ddoc2', null);
    const rows = await newPagination({ limit: 2 }).pager().getAll();
    expect(rows).toHaveLength(2);
  });

  it('test rows', async () => {
    mockResponses('a', 'b', null);
    const bookmarks = [];
    // eslint-disable-next-line no-restricted-syntax
    for await (const row of newPagination({ limit: 2 }).rows()) {
      bookmarks.push(row.bookmark);
    }
    expect(bookmarks).toEqual(['a', 'b', null]);
  });

  it('test skip is removed for subsequent pages', async () => {
    const { calls } = mockResponses('ddoc2', null);
    const iterator = new IndexInfoPageIterator(mockClient, {
      db: 'example-database',
      limit: 2,
      skip: 1,
    });
    expect(iterator.nextPageParams.skip).toBe(1);
    await iterator.next();
    expect(iterator.nextPageParams.skip).toBeUndefined();
    await iterator.next();
    expect(calls[0].skip).toBe(1);
    expect(calls[1].skip).toBeUndefined();
  });

  it('test startKey is only used for the first page', async () => {
    const { calls } = mockResponses('ddoc9', null);
    await newPagination({ startKey: 'ddoc5' }).pager().getAll();
    expect(calls[0].startKey).toBe('ddoc5');
    expect(calls[1].startKey).toBe('ddoc9');
  });

  it('test key is invalid', () => {
    const t = () => newPagination({ key: 'a' });
    expect(t).toThrow(
      "The param 'key' is invalid when using pagination. " +
        "No need to paginate as 'key' returns a single result for an ID."
    );
  });

  it('test keys is invalid', () => {
    const t = () => newPagination({ keys: ['a', 'b'] });
    expect(t).toThrow("The param 'keys' is invalid when using pagination.");
  });
});
