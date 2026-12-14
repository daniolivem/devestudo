-- Persiste o e-mail informado pelo aluno ao solicitar uma mentoria.
ALTER TABLE "Mentorship"
ADD COLUMN "email" VARCHAR(255);
