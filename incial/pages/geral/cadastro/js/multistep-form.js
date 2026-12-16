document.addEventListener("DOMContentLoaded", function () {
    const forms = document.querySelectorAll("form[data-multistep]");

    forms.forEach(function (form) {
        const steps = Array.from(form.querySelectorAll(".msf-step"));
        const indicators = Array.from(form.querySelectorAll(".msf-step-indicator"));
        const connectors = Array.from(form.querySelectorAll(".msf-step-connector"));
        const btnPrev = form.querySelector("[data-msf-prev]");
        const btnNext = form.querySelector("[data-msf-next]");
        const btnSubmit = form.querySelector('button[type="submit"]');
        const actionsBar = form.querySelector(".msf-actions");
        const alertBox = form.querySelector("[data-msf-alert]");
        const badgeText = document.querySelector("[data-msf-badge-text]");
        const reviewContainer = form.querySelector("[data-msf-review]");

        if (!steps.length) return;

        let currentStep = 0;

        function validarCPF(cpfFormatado) {
            const digits = cpfFormatado.replace(/\D/g, "");
            if (digits.length !== 11 || /^(\d)\1{10}$/.test(digits)) {
                return false;
            }
            let soma = 0;
            for (let i = 0; i < 9; i++) {
                soma += parseInt(digits.charAt(i), 10) * (10 - i);
            }
            let resto = (soma * 10) % 11;
            if (resto === 10 || resto === 11) resto = 0;
            if (resto !== parseInt(digits.charAt(9), 10)) return false;

            soma = 0;
            for (let i = 0; i < 10; i++) {
                soma += parseInt(digits.charAt(i), 10) * (11 - i);
            }
            resto = (soma * 10) % 11;
            if (resto === 10 || resto === 11) resto = 0;
            return resto === parseInt(digits.charAt(10), 10);
        }

        function obterMensagemErro(input) {
            const valor = input.value.trim();

            if (input.type === "file") {
                if (input.required && (!input.files || input.files.length === 0)) {
                    return "Selecione um arquivo obrigatório para continuar.";
                }
                if (input.files && input.files.length > 0 && input.accept) {
                    const permitidos = input.accept
                        .split(",")
                        .map(function (ext) { return ext.trim().toLowerCase(); });
                    const nomeArquivo = input.files[0].name.toLowerCase();
                    const valido = permitidos.some(function (ext) {
                        return nomeArquivo.endsWith(ext);
                    });
                    if (!valido) {
                        return "Formato inválido. Utilize: " + input.accept + ".";
                    }
                }
                return "";
            }

            if (input.required && !valor) {
                return "Este campo é obrigatório.";
            }

            if (!valor) {
                return "";
            }

            if (input.name === "cpf" && !validarCPF(valor)) {
                return "Informe um CPF válido (11 dígitos).";
            }

            if (input.name === "telefone") {
                const telDigitos = valor.replace(/\D/g, "");
                if (telDigitos.length < 10 || telDigitos.length > 11) {
                    return "Informe um telefone válido com DDD.";
                }
            }

            if (input.name === "cep") {
                const cepDigitos = valor.replace(/\D/g, "");
                if (cepDigitos.length !== 8) {
                    return "Informe um CEP válido com 8 dígitos.";
                }
            }

            if (input.type === "email") {
                const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
                if (!emailRegex.test(valor)) {
                    return "Informe um endereço de e-mail válido.";
                }
            }

            if (input.type === "date") {
                const hoje = new Date().toISOString().split("T")[0];
                if (valor > hoje || valor < "1900-01-01") {
                    return "Informe uma data de nascimento válida.";
                }
            }

            if ((input.name === "estado" || input.name === "crmv_state") && !/^[A-Za-z]{2}$/.test(valor)) {
                return "Informe a sigla UF com 2 letras.";
            }

            if (input.minLength > 0 && valor.length < input.minLength) {
                return "A senha deve ter no mínimo " + input.minLength + " caracteres.";
            }

            if (!input.checkValidity()) {
                return input.validationMessage || "Preencha este campo corretamente.";
            }

            return "";
        }

        function marcarCampo(input, mensagem) {
            const field = input.closest(".field");
            if (!field) return;

            let errorEl = field.querySelector(".msf-error");
            if (!errorEl) {
                errorEl = document.createElement("span");
                errorEl.className = "msf-error";
                errorEl.setAttribute("role", "alert");
                field.appendChild(errorEl);
            }

            if (mensagem) {
                field.classList.add("has-error");
                input.setAttribute("aria-invalid", "true");
                errorEl.innerHTML = '<i class="fa-solid fa-circle-exclamation" aria-hidden="true"></i> ' + mensagem;
            } else {
                field.classList.remove("has-error");
                input.removeAttribute("aria-invalid");
                errorEl.textContent = "";
            }
        }

        function validarEtapa(stepIndex) {
            const stepEl = steps[stepIndex];
            const inputs = Array.from(stepEl.querySelectorAll("input, select, textarea"));
            let primeiroInvalido = null;

            inputs.forEach(function (input) {
                const msg = obterMensagemErro(input);
                marcarCampo(input, msg);
                if (msg && !primeiroInvalido) {
                    primeiroInvalido = input;
                }
            });

            if (alertBox) {
                if (primeiroInvalido) {
                    alertBox.classList.add("is-visible");
                    primeiroInvalido.focus();
                } else {
                    alertBox.classList.remove("is-visible");
                }
            }

            return !primeiroInvalido;
        }

        function formatarValorRevisao(input) {
            if (input.type === "file") {
                return input.files && input.files.length > 0
                    ? input.files[0].name
                    : "Nenhum arquivo anexado";
            }
            const val = input.value.trim();
            if (!val) return "Não informado";
            if (input.type === "date") {
                const partes = val.split("-");
                if (partes.length === 3) {
                    return partes[2] + "/" + partes[1] + "/" + partes[0];
                }
            }
            return val;
        }

        function atualizarResumo() {
            if (!reviewContainer) return;

            const etapasAnteriores = steps.slice(0, steps.length - 1);
            const htmlGrupos = etapasAnteriores.map(function (stepEl, idx) {
                const titulo = stepEl.dataset.stepTitle || ("Etapa " + (idx + 1));
                const campos = Array.from(stepEl.querySelectorAll(".field")).map(function (field) {
                    const labelEl = field.querySelector("label");
                    const inputEl = field.querySelector("input, select, textarea");
                    if (!labelEl || !inputEl || inputEl.type === "password") return "";
                    const nomeCampo = labelEl.textContent.replace("*", "").trim();
                    const valorCampo = formatarValorRevisao(inputEl);
                    return (
                        '<div class="msf-review-item">' +
                            "<span>" + nomeCampo + "</span>" +
                            "<strong>" + valorCampo.replace(/</g, "&lt;").replace(/>/g, "&gt;") + "</strong>" +
                        "</div>"
                    );
                }).join("");

                return (
                    '<div class="msf-review-group">' +
                        '<div class="msf-review-group-top">' +
                            "<strong>" + titulo + "</strong>" +
                            '<button type="button" class="msf-review-edit" data-msf-goto="' + idx + '">Editar</button>' +
                        "</div>" +
                        '<div class="msf-review-grid">' + campos + "</div>" +
                    "</div>"
                );
            }).join("");

            reviewContainer.innerHTML = htmlGrupos;
        }

        function irParaEtapa(novoIndice) {
            if (novoIndice < 0 || novoIndice >= steps.length) return;

            currentStep = novoIndice;

            if (alertBox) {
                alertBox.classList.remove("is-visible");
            }

            steps.forEach(function (stepEl, idx) {
                const ativa = idx === currentStep;
                stepEl.classList.toggle("is-active", ativa);
                stepEl.setAttribute("aria-hidden", ativa ? "false" : "true");
            });

            indicators.forEach(function (ind, idx) {
                const circle = ind.querySelector(".msf-step-circle");
                ind.classList.remove("is-active", "is-completed");
                ind.removeAttribute("aria-current");

                if (idx < currentStep) {
                    ind.classList.add("is-completed");
                    if (circle) {
                        circle.innerHTML = '<i class="fa-solid fa-check" aria-hidden="true"></i>';
                    }
                } else if (idx === currentStep) {
                    ind.classList.add("is-active");
                    ind.setAttribute("aria-current", "step");
                    if (circle) {
                        circle.textContent = String(idx + 1);
                    }
                } else if (circle) {
                    circle.textContent = String(idx + 1);
                }
            });

            connectors.forEach(function (conn, idx) {
                conn.classList.remove("is-partial", "is-complete");
                if (idx < currentStep) {
                    conn.classList.add("is-complete");
                } else if (idx === currentStep && currentStep < steps.length - 1) {
                    conn.classList.add("is-partial");
                }
            });

            if (badgeText) {
                badgeText.textContent = "Etapa " + (currentStep + 1) + " de " + steps.length;
            }

            const primeiraEtapa = currentStep === 0;
            const ultimaEtapa = currentStep === steps.length - 1;

            if (btnPrev) {
                btnPrev.style.display = primeiraEtapa ? "none" : "inline-flex";
            }

            if (actionsBar) {
                actionsBar.classList.toggle("msf-actions--single", primeiraEtapa);
            }

            if (btnNext) {
                btnNext.style.display = ultimaEtapa ? "none" : "inline-flex";
            }

            if (btnSubmit) {
                btnSubmit.style.display = ultimaEtapa ? "inline-flex" : "none";
            }

            if (ultimaEtapa) {
                atualizarResumo();
            }
        }

        // Eventos dos botões Anterior / Próximo
        if (btnPrev) {
            btnPrev.addEventListener("click", function () {
                irParaEtapa(currentStep - 1);
            });
        }

        if (btnNext) {
            btnNext.addEventListener("click", function () {
                if (validarEtapa(currentStep)) {
                    irParaEtapa(currentStep + 1);
                }
            });
        }

        // Navegação clicando nos números do stepper
        indicators.forEach(function (ind, targetIdx) {
            ind.addEventListener("click", function () {
                if (targetIdx <= currentStep) {
                    irParaEtapa(targetIdx);
                    return;
                }
                for (let i = currentStep; i < targetIdx; i++) {
                    if (!validarEtapa(i)) {
                        irParaEtapa(i);
                        return;
                    }
                }
                irParaEtapa(targetIdx);
            });
        });

        // Botões "Editar" dentro do resumo da última etapa
        form.addEventListener("click", function (event) {
            const editBtn = event.target.closest("[data-msf-goto]");
            if (editBtn) {
                const destino = parseInt(editBtn.getAttribute("data-msf-goto"), 10);
                if (!Number.isNaN(destino)) {
                    irParaEtapa(destino);
                }
            }
        });

        // Limpa erro em tempo real e mostra nome do arquivo selecionado
        form.querySelectorAll("input, select, textarea").forEach(function (input) {
            const evento = input.type === "file" || input.type === "date" ? "change" : "input";
            input.addEventListener(evento, function () {
                const field = input.closest(".field");
                if (field && field.classList.contains("has-error")) {
                    const msg = obterMensagemErro(input);
                    marcarCampo(input, msg);
                }

                if (input.type === "file") {
                    const infoEl = field ? field.querySelector(".msf-file-info") : null;
                    if (infoEl) {
                        if (input.files && input.files.length > 0) {
                            const tamKB = Math.max(1, Math.round(input.files[0].size / 1024));
                            infoEl.textContent = "Selecionado: " + input.files[0].name + " (" + tamKB + " KB)";
                        } else {
                            infoEl.textContent = "Formatos aceitos: PDF, JPG ou PNG.";
                        }
                    }
                }
            });
        });

        // Alternar visibilidade da senha sem alterar o campo original
        form.querySelectorAll("[data-msf-toggle-pass]").forEach(function (toggleBtn) {
            toggleBtn.addEventListener("click", function () {
                const wrap = toggleBtn.closest(".msf-input-wrap");
                const passInput = wrap ? wrap.querySelector("input") : null;
                const icon = toggleBtn.querySelector("i");
                if (!passInput) return;

                const mostrar = passInput.type === "password";
                passInput.type = mostrar ? "text" : "password";
                toggleBtn.setAttribute("aria-label", mostrar ? "Ocultar senha" : "Mostrar senha");
                if (icon) {
                    icon.className = mostrar ? "fa-solid fa-eye-slash" : "fa-solid fa-eye";
                }
            });
        });

        // Impede envio prematuro com Enter em etapas intermediárias
        form.addEventListener("keydown", function (event) {
            if (event.key === "Enter" && event.target.tagName === "INPUT") {
                if (currentStep < steps.length - 1) {
                    event.preventDefault();
                    if (validarEtapa(currentStep)) {
                        irParaEtapa(currentStep + 1);
                    }
                }
            }
        });

        // Validação final antes do envio nativo ao Back-end PHP
        form.addEventListener("submit", function (event) {
            for (let i = 0; i < steps.length; i++) {
                if (!validarEtapa(i)) {
                    event.preventDefault();
                    irParaEtapa(i);
                    return;
                }
            }
        });

        // Inicializa na primeira etapa
        irParaEtapa(0);
    });
});
