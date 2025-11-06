

export const KEYWORD_MAPPINGS = {
    ean: ["ean", "código", "cod", "barras", "codigo"],
    descricao: ["descricao", "descrição", "produto", "nome", "desc"],
    preco: ["preco", "preço", "valor", "price", "unitario", "unitário"],
};

export const ACCEPTED_FILE_TYPES = {
    'text/csv': ['.csv'],
    'text/plain': ['.txt'],
    'application/vnd.ms-excel': ['.xls'],
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
    'application/pdf': ['.pdf'],
    'application/msword': ['.doc'],
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
    'image/png': ['.png'],
    'image/jpeg': ['.jpg', '.jpeg'],
};