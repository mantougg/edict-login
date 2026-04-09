// ==UserScript==
// @name         三省六部 Dashboard 自动登录
// @namespace    https://github.com/cft0808/edict
// @version      1.0
// @description  自动检测登录状态 + 优化UI + 显示/隐藏密码
// @match        <用户手动维护，三省六部服务对应的访问URL>
// @grant        none
// @run-at       document-end
// ==/UserScript==

(function () {
    'use strict';

    const CONFIG = {
        STATUS_URL: location.origin + '/api/live-status',
        LOGIN_URL: location.origin + '/api/auth/login',
        RETRY_DELAY: 600
    };

    let modalVisible = false;

    const sleep = (ms) => new Promise(r => setTimeout(r, ms));

    async function performLogin(password, ui) {
        try {
            ui.setLoading(true);

            const res = await fetch(CONFIG.LOGIN_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ password }),
                credentials: 'include'
            });

            const data = await res.json();

            if (data.ok) {
                ui.showSuccess('登录成功，正在刷新...');
                await sleep(800);
                location.reload();
            } else {
                ui.setError(data.message || data.error || '登录失败');
                ui.setLoading(false);
            }

        } catch (err) {
            console.error(err);
            ui.setError('网络异常，请重试');
            ui.setLoading(false);
        }
    }

    function createLoginModal() {
        if (modalVisible) return;
        modalVisible = true;

        const wrapper = document.createElement('div');
        wrapper.innerHTML = `
        <div id="edict-modal">
            <div class="edict-card">
                <div class="edict-title">Edict 数据面板登录</div>

                <div class="edict-input-wrapper">
                    <input id="edict-input" type="password" placeholder="请输入密码"/>
                    <span id="edict-toggle">👁️</span>
                </div>

                <div id="edict-error"></div>

                <div class="edict-actions">
                    <button id="edict-login">登录</button>
                    <button id="edict-cancel">取消</button>
                </div>
            </div>
        </div>

        <style>
        #edict-modal {
            position: fixed;
            inset: 0;
            background: rgba(0,0,0,0.4);
            backdrop-filter: blur(8px);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 99999;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto;
        }

        .edict-card {
            width: 340px;
            padding: 28px;
            border-radius: 16px;
            background: #ffffff;
            box-shadow:
                0 10px 25px rgba(0,0,0,0.15),
                0 4px 10px rgba(0,0,0,0.05);
            animation: fadeIn .25s ease;
        }

        .edict-title {
            text-align: center;
            font-weight: 600;
            margin-bottom: 18px;
            color: #111827;
        }

        /* 输入框容器（用于放 👁️） */
        .edict-input-wrapper {
            position: relative;
        }

        #edict-input {
            width: 100%;
            padding: 12px 40px 12px 12px; /* 右侧留空间给按钮 */
            border-radius: 10px;
            border: 1px solid #d1d5db;
            outline: none;
            transition: .2s;

            color: #111827;
            font-weight: 500;
            font-size: 16px;
            letter-spacing: 2px;
            caret-color: #4f46e5;
        }

        #edict-input::placeholder {
            color: #9ca3af;
            letter-spacing: normal;
        }

        #edict-input:focus {
            border-color: #4f46e5;
            box-shadow: 0 0 0 3px rgba(79,70,229,.35);
            transform: scale(1.01);
        }

        /* 👁️按钮 */
        #edict-toggle {
            position: absolute;
            right: 12px;
            top: 50%;
            transform: translateY(-50%);
            cursor: pointer;
            font-size: 16px;
            opacity: 0.6;
            transition: .2s;
        }

        #edict-toggle:hover {
            opacity: 1;
            transform: translateY(-50%) scale(1.1);
        }

        #edict-error {
            height: 18px;
            font-size: 12px;
            color: #ef4444;
            margin-top: 6px;
        }

        .edict-actions {
            display: flex;
            gap: 10px;
            margin-top: 16px;
        }

        #edict-login {
            flex: 1;
            background: linear-gradient(135deg,#6366f1,#4f46e5);
            color: #fff;
        }

        #edict-cancel {
            flex: 1;
            background: #e5e7eb;
            color: #111827;
        }

        button {
            padding: 11px;
            border: none;
            border-radius: 10px;
            cursor: pointer;
            transition: .2s;
        }

        button:hover {
            transform: translateY(-1px);
        }

        @keyframes fadeIn {
            from {opacity:0; transform:translateY(10px)}
            to {opacity:1; transform:translateY(0)}
        }
        </style>
        `;

        document.body.appendChild(wrapper);

        const modal = wrapper.querySelector('#edict-modal');
        const input = wrapper.querySelector('#edict-input');
        const toggle = wrapper.querySelector('#edict-toggle');
        const loginBtn = wrapper.querySelector('#edict-login');
        const cancelBtn = wrapper.querySelector('#edict-cancel');
        const errorEl = wrapper.querySelector('#edict-error');

        input.focus();

        /* 👁️ 显示/隐藏密码 */
        toggle.onclick = () => {
            const isPassword = input.type === 'password';
            input.type = isPassword ? 'text' : 'password';
            toggle.textContent = isPassword ? '🙈' : '👁️';
        };

        const ui = {
            setError(msg) {
                errorEl.textContent = msg;
            },
            setLoading(flag) {
                loginBtn.disabled = flag;
                loginBtn.textContent = flag ? '登录中...' : '登录';
            },
            showSuccess(msg) {
                errorEl.style.color = '#22c55e';
                errorEl.textContent = msg;
            },
            close() {
                wrapper.remove();
                modalVisible = false;
            }
        };

        loginBtn.onclick = () => {
            const pwd = input.value.trim();
            if (!pwd) {
                ui.setError('请输入密码');
                return;
            }
            performLogin(pwd, ui);
        };

        cancelBtn.onclick = () => {
            ui.close();
            setTimeout(createLoginModal, CONFIG.RETRY_DELAY);
        };

        input.addEventListener('keydown', e => {
            if (e.key === 'Enter') loginBtn.click();
            if (e.key === 'Escape') ui.close();
        });

        modal.addEventListener('click', (e) => {
            if (e.target === modal) ui.close();
        });
    }

    async function checkLoginStatus() {
        try {
            const res = await fetch(CONFIG.STATUS_URL, {
                credentials: 'include'
            });

            const data = await res.json();

            if (data.ok === false) {
                createLoginModal();
            }

        } catch (err) {
            console.warn('状态检测失败，进入兜底登录');
            createLoginModal();
        }
    }

    function init() {
        setTimeout(checkLoginStatus, 800);
    }

    init();

})();