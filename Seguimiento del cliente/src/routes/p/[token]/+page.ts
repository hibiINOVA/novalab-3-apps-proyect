import type { PageParams } from './$types';

export const prerender = false;

export const load = ({ params }: { params: PageParams }) => ({
  token: (params.token as string) ?? '',
});
