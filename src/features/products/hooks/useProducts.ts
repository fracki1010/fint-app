import {
  useQuery,
  useMutation,
  useQueryClient,
  useInfiniteQuery,
} from "@tanstack/react-query";
import api from "@shared/api/axios";
import { Product, PriceTiers } from "@shared/types";

export interface ProductDetailResponse {
  product: Product;
}

export interface ProductPayload extends Omit<Partial<Product>, "group"> {
  categories?: string[];
  // null clears the group when editing
  group?: string | null;
  priceTiers?: PriceTiers;
}

export interface PaginatedProductsResponse {
  products: Product[];
  totalPages: number;
  currentPage: number;
  total: number;
  hasNextPage: boolean;
  categories?: string[];
}

function normalizePaginatedProductsResponse(
  data: PaginatedProductsResponse | Product[],
  pageParam: number,
): PaginatedProductsResponse {
  if (Array.isArray(data)) {
    return {
      products: data,
      totalPages: 1,
      currentPage: pageParam,
      total: data.length,
      hasNextPage: false,
    };
  }

  return {
    products: Array.isArray(data.products) ? data.products : [],
    totalPages: data.totalPages ?? 1,
    currentPage: data.currentPage ?? pageParam,
    total: data.total ?? data.products?.length ?? 0,
    hasNextPage: data.hasNextPage ?? false,
  };
}

export function useProducts(options?: { enabled?: boolean }) {
  const queryClient = useQueryClient();

  const {
    data: products = [],
    isLoading: loading,
    error,
  } = useQuery({
    queryKey: ["products"],
    enabled: options?.enabled ?? true,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const response = await api.get<Product[]>("/products");

      return response.data;
    },
  });

  const createProductMutation = useMutation({
    mutationFn: async (productData: ProductPayload) => {
      const response = await api.post<Product>("/products", productData);

      return response.data;
    },
    onSuccess: (newProduct) => {
      queryClient.setQueryData(["products"], (old: Product[] = []) => [
        ...old,
        newProduct,
      ]);
      queryClient.setQueryData(["product", newProduct._id], {
        product: newProduct,
      });
      queryClient.invalidateQueries({ queryKey: ["products-infinite"] });
      queryClient.invalidateQueries({ queryKey: ["products-paginated"] });
    },
  });

  const updateProductMutation = useMutation({
    mutationFn: async ({
      id,
      productData,
    }: {
      id: string;
      productData: ProductPayload;
    }) => {
      const response = await api.put<Product>(`/products/${id}`, productData);

      return response.data;
    },
    onSuccess: (updatedProduct) => {
      queryClient.setQueryData(["products"], (old: Product[] = []) =>
        old.map((p) => (p._id === updatedProduct._id ? updatedProduct : p)),
      );
      queryClient.setQueryData(["product", updatedProduct._id], {
        product: updatedProduct,
      });
      queryClient.invalidateQueries({ queryKey: ["products-infinite"] });
      queryClient.invalidateQueries({ queryKey: ["products-paginated"] });
    },
  });

  const deleteProductMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/products/${id}`);

      return id;
    },
    onSuccess: (deletedId) => {
      queryClient.setQueryData(["products"], (old: Product[] = []) =>
        old.filter((p) => p._id !== deletedId),
      );
      queryClient.removeQueries({ queryKey: ["product", deletedId] });
      queryClient.invalidateQueries({ queryKey: ["products-infinite"] });
      queryClient.invalidateQueries({ queryKey: ["products-paginated"] });
    },
  });

  return {
    products,
    loading,
    error: error?.message || null,
    createProduct: createProductMutation.mutateAsync,
    updateProduct: updateProductMutation.mutateAsync,
    deleteProduct: deleteProductMutation.mutateAsync,
    isCreating: createProductMutation.isPending,
    isUpdating: updateProductMutation.isPending,
    isDeleting: deleteProductMutation.isPending,
  };
}

export function useInfiniteProducts(limit = 20) {
  const {
    data,
    isLoading,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ["products-infinite", limit],
    initialPageParam: 1,
    queryFn: async ({ pageParam }) => {
      const response = await api.get<PaginatedProductsResponse | Product[]>(
        "/products",
        {
          params: { page: pageParam, limit },
        },
      );

      return normalizePaginatedProductsResponse(response.data, pageParam);
    },
    getNextPageParam: (lastPage) =>
      lastPage.hasNextPage ? lastPage.currentPage + 1 : undefined,
  });

  const products = data?.pages.flatMap((page) => page.products) || [];
  const total = data?.pages[0]?.total || 0;

  return {
    products,
    total,
    loading: isLoading,
    error: error?.message || null,
    fetchNextPage,
    hasNextPage: hasNextPage ?? false,
    isFetchingNextPage,
  };
}

// Filters are applied by the server, so pagination and totals match what the user sees.
export function usePaginatedProducts({
  page = 1,
  limit = 10,
  search = "",
  type,
  category,
  group,
  lowStock = false,
  status,
}: {
  page?: number;
  limit?: number;
  search?: string;
  type?: string;
  category?: string;
  group?: string;
  lowStock?: boolean;
  status?: "inactive";
}) {
  const { data, isLoading, error } = useQuery({
    queryKey: [
      "products-paginated",
      page,
      limit,
      search,
      type,
      category,
      group,
      lowStock,
      status,
    ],
    staleTime: 30_000,
    queryFn: async () => {
      const params: Record<string, string | number> = { page, limit };

      if (search.trim()) params.search = search.trim();
      if (type) params.type = type;
      if (category) params.category = category;
      if (group) params.group = group;
      if (lowStock) params.lowStock = "true";
      if (status) params.status = status;

      const response = await api.get<PaginatedProductsResponse>("/products", {
        params,
      });

      return response.data;
    },
    placeholderData: (prev: any) => prev,
  });

  const typedData = data as PaginatedProductsResponse | undefined;

  return {
    products: typedData?.products || [],
    total: typedData?.total || 0,
    totalPages: typedData?.totalPages || 1,
    currentPage: typedData?.currentPage || page,
    categories: typedData?.categories || [],
    loading: isLoading,
    error: error?.message || null,
  } as {
    products: Product[];
    total: number;
    totalPages: number;
    currentPage: number;
    categories: string[];
    loading: boolean;
    error: string | null;
  };
}

export function useProductDetail(id?: string) {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["product", id],
    enabled: Boolean(id),
    queryFn: async () => {
      const response = await api.get<ProductDetailResponse | Product>(
        `/products/${id}`,
      );

      if ("product" in response.data) {
        return response.data;
      }

      return { product: response.data };
    },
  });

  return {
    product: data?.product || null,
    loading: isLoading,
    error: error?.message || null,
    refetch,
  };
}
