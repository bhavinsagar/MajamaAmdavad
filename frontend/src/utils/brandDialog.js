const ROOT_ID = "majama-brand-dialog-root";

function ensureRoot() {
  let root = document.getElementById(ROOT_ID);
  if (!root) {
    root = document.createElement("div");
    root.id = ROOT_ID;
    document.body.appendChild(root);
  }
  return root;
}

function createModal({
  title = "Majama Ahmedabad",
  message = "",
  mode = "alert", // alert | confirm | prompt
  defaultValue = "",
  inputType = "text",
  confirmText = "OK",
  cancelText = "Cancel",
  danger = false,
}) {
  return new Promise((resolve) => {
    const root = ensureRoot();
    const overlay = document.createElement("div");
    overlay.style.cssText =
      "position:fixed;inset:0;z-index:99999;background:rgba(20,45,78,0.52);backdrop-filter:blur(2px);display:flex;align-items:center;justify-content:center;padding:16px;";

    const card = document.createElement("div");
    card.setAttribute("role", "dialog");
    card.setAttribute("aria-modal", "true");
    card.style.cssText =
      "width:100%;max-width:420px;background:#FFFFFF;border-radius:16px;border:2px solid #142D4E;border-top:6px solid #800020;box-shadow:0 22px 48px rgba(20,45,78,0.28);padding:20px 20px 18px;font-family:inherit;color:#142D4E;";

    const head = document.createElement("div");
    head.style.cssText =
      "display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:8px;";

    const titleEl = document.createElement("h3");
    titleEl.textContent = title;
    titleEl.style.cssText =
      "margin:0;font-size:16.5px;font-weight:800;color:#142D4E;";

    const closeX = document.createElement("button");
    closeX.type = "button";
    closeX.textContent = "✕";
    closeX.setAttribute("aria-label", "Close");
    closeX.style.cssText =
      "border:none;background:transparent;color:#800020;font-size:16px;font-weight:800;cursor:pointer;padding:2px 6px;";

    head.appendChild(titleEl);
    head.appendChild(closeX);
    card.appendChild(head);

    if (message) {
      const msgEl = document.createElement("p");
      msgEl.textContent = message;
      msgEl.style.cssText =
        "margin:0 0 14px;font-size:13.5px;line-height:1.55;color:#334155;white-space:pre-line;";
      card.appendChild(msgEl);
    }

    let inputEl = null;
    if (mode === "prompt") {
      inputEl = document.createElement("input");
      inputEl.type = inputType || "text";
      inputEl.value = defaultValue || "";
      inputEl.style.cssText =
        "width:100%;box-sizing:border-box;padding:10px 12px;border-radius:10px;border:1.5px solid #142D4E;font-size:13px;color:#142D4E;background:#f8fafc;margin-bottom:14px;";
      card.appendChild(inputEl);
    }

    const actions = document.createElement("div");
    actions.style.cssText =
      "display:flex;justify-content:flex-end;gap:10px;flex-wrap:wrap;";

    function cleanup(result) {
      window.removeEventListener("keydown", onKeyDown);
      overlay.remove();
      resolve(result);
    }

    function onKeyDown(e) {
      if (e.key === "Escape") {
        cleanup(mode === "confirm" ? false : mode === "prompt" ? null : undefined);
      } else if (e.key === "Enter" && mode !== "confirm") {
        cleanup(mode === "prompt" ? inputEl?.value ?? "" : undefined);
      }
    }

    if (mode === "confirm" || mode === "prompt") {
      const cancelBtn = document.createElement("button");
      cancelBtn.type = "button";
      cancelBtn.textContent = cancelText;
      cancelBtn.style.cssText =
        "padding:9px 16px;border-radius:10px;border:1.5px solid #142D4E;background:#FFFFFF;color:#142D4E;font-size:13px;font-weight:700;cursor:pointer;";
      cancelBtn.onclick = () => cleanup(mode === "confirm" ? false : null);
      actions.appendChild(cancelBtn);
    }

    const okBtn = document.createElement("button");
    okBtn.type = "button";
    okBtn.textContent = confirmText;
    okBtn.style.cssText = `padding:9px 18px;border-radius:10px;border:none;background:${
      danger ? "#800020" : "#142D4E"
    };color:#FFFFFF;font-size:13px;font-weight:700;cursor:pointer;`;
    okBtn.onclick = () =>
      cleanup(
        mode === "confirm" ? true : mode === "prompt" ? inputEl?.value ?? "" : undefined,
      );
    actions.appendChild(okBtn);

    closeX.onclick = () =>
      cleanup(mode === "confirm" ? false : mode === "prompt" ? null : undefined);
    overlay.onclick = (e) => {
      if (e.target === overlay) {
        cleanup(mode === "confirm" ? false : mode === "prompt" ? null : undefined);
      }
    };

    card.appendChild(actions);
    overlay.appendChild(card);
    root.appendChild(overlay);
    window.addEventListener("keydown", onKeyDown);

    window.setTimeout(() => {
      if (inputEl) {
        inputEl.focus();
        inputEl.select();
      } else {
        okBtn.focus();
      }
    }, 20);
  });
}

export function brandAlert(message, title = "Majama Ahmedabad") {
  return createModal({ title, message, mode: "alert", confirmText: "OK" });
}

export function brandConfirm(
  message,
  { title = "Please Confirm", confirmText = "Confirm", cancelText = "Cancel", danger = true } = {},
) {
  return createModal({
    title,
    message,
    mode: "confirm",
    confirmText,
    cancelText,
    danger,
  });
}

export function brandPrompt(
  message,
  defaultValue = "",
  { title = "Copy Details", confirmText = "Done", cancelText = "Close", inputType = "text" } = {},
) {
  return createModal({
    title,
    message,
    mode: "prompt",
    defaultValue,
    inputType,
    confirmText,
    cancelText,
    danger: false,
  });
}
