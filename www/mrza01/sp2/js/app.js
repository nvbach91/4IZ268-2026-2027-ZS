$(document).ready(() => {
  const App = {
    storageKey: "vn_dating_sim_state",
    mockApiUrl: "https://6b2596e1b0d81f3ce2a12518.mockapi.io",
    USE_API: false,

    state: {
      playerName: "",
      currentSceneId: "1",
      loveMeter: 0,
      timeOfDay: "morning",
      location: "tram 52T",
      inventory: ["wallet", "phone", "keys"],
      unlockedEndings: [],
    },

    typedInstance: null,
    isLoading: false,
    elements: {},

    itemImages: {
      wallet: "./img/wallet.png",
      phone: "./img/phone.png",
      keys: "./img/keys.png",
      tulips: "./img/tulips.png",
      rock: "./img/rock.png",
      ball: "./img/ball.png",
      flower: "./img/flower.png",
    },

    init() {
      this.cacheElements();
      this.loadStateFromStorage();
      this.bindEvents();
      this.renderInventory();
      this.renderUnlockedEndings();
    },

    cacheElements() {
      this.elements = {
        navButtons: $(".nav-btn"),
        views: $(".view-section"),
        statusMessage: $("#status-message"),
        loaderOverlay: $("#loader-overlay"),
        startForm: $("#start-form"),
        playerNameInput: $("#player-name-input"),
        nameError: $("#name-error"),
        continueGameBtn: $("#continue-game-btn"),
        hudTime: $("#hud-time"),
        hudLocation: $("#hud-location"),
        hudLoveValue: $("#hud-love-value"),
        loveBarFill: $("#love-bar-fill"),
        hintBtn: $("#hint-btn"),
        hintText: $("#hint-text"),
        saveBtn: $("#save-btn"),
        vnStage: $("#vn-stage"),
        characterLeft: $("#character-left"),
        characterRight: $("#character-right"),
        speakerName: $("#speaker-name"),
        dialogueText: $("#dialogue-text"),
        choicesContainer: $("#choices-container"),
        inventoryList: $("#inventory-list"),
        unlockedEndingsList: $("#unlocked-endings-list"),
        clearDataBtn: $("#clear-data-btn"),
        globalStatsContainer: $("#global-stats-container"),
        refreshStatsBtn: $("#refresh-stats-btn"),
      };
    },

    bindEvents() {
      this.elements.navButtons.on("click", (event) => {
        let targetView = $(event.currentTarget).data("view");
        this.switchView(targetView);
      });

      this.elements.playerNameInput.on("input", () => {
        this.elements.nameError.addClass("hidden").text("");
        this.elements.playerNameInput.removeClass("input-error");
      });

      this.elements.startForm.on("submit", (event) => {
        event.preventDefault();
        this.handleStartFormSubmit();
      });

      this.elements.continueGameBtn.on("click", () => {
        this.switchView("game-view");
        const scene = scenes[this.state.currentSceneId];
        if (scene) {
          this.renderScene(scene);
        }
      });

      this.elements.saveBtn.on("click", () => {
        this.saveStateToStorage();
        this.showStatus("Game progress saved in browser.", "success");
      });

      this.elements.hintBtn.on("click", () => {
        const $hint = this.elements.hintText;
        const hintText =
          scenes[this.state.currentSceneId]?.hint || "No hint for this scene.";

        if ($hint.hasClass("hidden") || $hint.text() !== hintText) {
          $hint.removeClass("hidden").text(hintText);
        } else {
          $hint.addClass("hidden").text("");
        }
      });

      this.elements.refreshStatsBtn.on("click", () => {
        this.fetchGlobalStats();
      });

      this.elements.clearDataBtn.on("click", () => {
        this.resetStorage();
      });

      this.elements.characterLeft.on("error", () => {
        this.elements.characterLeft.addClass("hidden");
      });

      this.elements.characterRight.on("error", () => {
        this.elements.characterRight.addClass("hidden");
      });
    },

    switchView(viewId) {
      this.showStatus();
      this.elements.views.addClass("hidden");
      $(`#${viewId}`).removeClass("hidden");

      this.elements.navButtons.removeClass("active");
      $(`.nav-btn[data-view="${viewId}"]`).addClass("active");

      if (viewId === "endings-view") {
        this.renderUnlockedEndings();
        this.fetchGlobalStats();
      }
    },

    handleStartFormSubmit() {
      const rawName = this.elements.playerNameInput.val();
      const cleanName = rawName.trim();
      const validPattern =
        /^[a-zA-Z0-9áčďéěíňóřšťúůýžÁČĎÉĚÍŇÓŘŠŤÚŮŽÝ _-]{2,20}$/;

      this.elements.nameError.addClass("hidden").text("");
      this.elements.playerNameInput.removeClass("input-error");

      if (!validPattern.test(cleanName)) {
        this.elements.nameError
          .removeClass("hidden")
          .text("Enter a valid name (2 to 20 characters, no special symbols).");
        this.elements.playerNameInput.addClass("input-error");
        return;
      }

      if (
        cleanName.toLowerCase() === "jakub" ||
        cleanName.toLowerCase() === "kuba" ||
        cleanName.toLowerCase() === "ondra" ||
        cleanName.toLowerCase() === "ondřej" ||
        cleanName.toLowerCase() === "tomáš"
      ) {
        this.elements.nameError
          .removeClass("hidden")
          .text(
            "Absolute red flag lol. Your date has already blocked you and you're coping.",
          );
        this.elements.playerNameInput.addClass("input-error");
        return;
      }

      const previousEndings = this.state.unlockedEndings || [];
      this.state = {
        playerName: cleanName,
        currentSceneId: "1",
        loveMeter: 0,
        timeOfDay: "morning",
        location: "tram 52T",
        inventory: ["wallet", "phone", "keys"],
        unlockedEndings: previousEndings,
      };

      this.saveStateToStorage();
      this.switchView("game-view");

      this.loadScene("1");
    },

    async loadScene(sceneId) {
      if (this.isLoading) {
        return;
      }

      this.setLoading(true);

      try {
        let sceneData = null;

        if (this.USE_API) {
          const response = await fetch(`${this.mockApiUrl}/scenes/${sceneId}`);
          if (!response.ok) {
            throw new Error(`Server error: ${response.status}`);
          }
          sceneData = await response.json();
        } else {
          await new Promise((resolve) => setTimeout(resolve, 200));
          sceneData = scenes[sceneId];
        }

        if (!sceneData) {
          throw new Error(`Scene ID ${sceneId} not found.`);
        }

        this.applySceneEffects(sceneData);
        this.renderScene(sceneData);
      } catch (error) {
        this.showStatus(`Failed to load scene: ${error.message}`, "error");
      } finally {
        this.setLoading(false);
      }
    },

    applySceneEffects(scene) {
      if (scene.id === "1") {
        this.state.loveMeter = 0;
        this.state.inventory = ["wallet", "phone", "keys"];
      }
      this.state.currentSceneId = scene.id;
      this.state.timeOfDay = scene.timeOfDay || this.state.timeOfDay;
      this.state.location = scene.location || this.state.location;

      if (typeof scene.affection === "number") {
        const updatedLove = this.state.loveMeter + scene.affection;
        this.state.loveMeter = Math.max(0, Math.min(100, updatedLove));
      }

      if (scene.addItem && !this.state.inventory.includes(scene.addItem)) {
        this.state.inventory.push(scene.addItem);
      }

      if (scene.removeItem) {
        this.state.inventory = this.state.inventory.filter(
          (item) => item !== scene.removeItem,
        );
      }

      if (scene.endingTitle) {
        const isNewEnding = !this.state.unlockedEndings.includes(
          scene.endingTitle,
        );
        if (isNewEnding) {
          this.state.unlockedEndings.push(scene.endingTitle);
          this.submitEndingResult(scene.endingTitle);
        }
      }

      this.saveStateToStorage();
    },

    renderScene(scene) {
      this.elements.hudTime.text(this.state.timeOfDay);
      this.elements.hudLocation.text(this.state.location);
      this.elements.hudLoveValue.text(`${this.state.loveMeter} %`);
      this.elements.loveBarFill.css("width", `${this.state.loveMeter}%`);

      if (scene.background) {
        this.elements.vnStage.css(
          "background-image",
          `url('${scene.background}')`,
        );
      }

      this.elements.characterLeft.removeClass(
        "character-center character-left character-cipher inactive-speaker",
      );
      this.elements.characterRight.removeClass(
        "character-right inactive-speaker",
      );

      if (scene.leftCharacter || scene.rightCharacter) {
        if (scene.leftCharacter) {
          this.elements.characterLeft
            .removeClass("hidden")
            .addClass("character-left")
            .attr("src", scene.leftCharacter);
        } else {
          this.elements.characterLeft.addClass("hidden");
        }

        if (scene.rightCharacter) {
          this.elements.characterRight
            .removeClass("hidden")
            .addClass("character-right")
            .attr("src", scene.rightCharacter);
        } else {
          this.elements.characterRight.addClass("hidden");
        }

        if (scene.activeSpeaker === "left") {
          this.elements.characterRight.addClass("inactive-speaker");
        } else if (scene.activeSpeaker === "right") {
          this.elements.characterLeft.addClass("inactive-speaker");
        }
      } else if (scene.character) {
        const positionClass = scene.cipher
          ? "character-cipher"
          : "character-center";
        this.elements.characterLeft
          .removeClass("hidden character-cipher")
          .addClass(positionClass)
          .attr("src", scene.character);
        this.elements.characterRight.addClass("hidden");
      } else {
        this.elements.characterLeft.addClass("hidden");
        this.elements.characterRight.addClass("hidden");
      }

      const speakerLabel =
        scene.speaker === "Player" ? this.state.playerName : scene.speaker;
      this.elements.speakerName.text(speakerLabel);

      if (scene.isMonologue) {
        this.elements.dialogueText.css("font-style", "italic");
      } else {
        this.elements.dialogueText.css("font-style", "normal");
      }

      const formattedText = (scene.text || "").replace(
        "{playerName}",
        this.state.playerName,
      );
      if (this.typedInstance) {
        this.typedInstance.destroy();
      }
      this.elements.dialogueText.text("");
      this.typedInstance = new Typed("#dialogue-text", {
        strings: [formattedText],
        typeSpeed: 17,
        showCursor: false,
      });

      this.elements.vnStage.off("click.advance");
      this.elements.vnStage.css("cursor", "default");

      if (scene.cipher) {
        const placeholder = this.escapeHtml(
          scene.cipher.placeholder || "Enter answer...",
        );
        this.elements.choicesContainer.html(`
              <form id="cipher-form" class="cipher-form">
                  <input
                      type="text"
                      id="cipher-input"
                      class="cipher-input"
                      placeholder="${placeholder}"
                      autocomplete="off"
                      required
                  >
                  <button type="submit" class="choice-btn">Submit</button>
                  <p id="cipher-error" class="cipher-error hidden"></p>
              </form>
          `);

        $("#cipher-form").on("submit", (event) => {
          event.preventDefault();
          event.stopPropagation();
          const userAnswer = $("#cipher-input").val().trim().toLowerCase();
          const correctAnswer = String(scene.cipher.answer)
            .trim()
            .toLowerCase();

          if (userAnswer === correctAnswer) {
            this.loadScene(String(scene.cipher.nextSceneId));
          } else {
            $("#cipher-error")
              .removeClass("hidden")
              .text("Wrong code, try again.");
            $("#cipher-input").val("").focus();
          }
        });
      } else if (this.getVisibleChoices(scene).length === 0) {
        this.elements.choicesContainer.html(
          '<p class="continue-hint">Click anywhere to continue &rarr;</p>',
        );

        const nextId = this.resolveNextScene(scene);
        if (nextId) {
          this.elements.vnStage.css("cursor", "pointer");
          this.elements.vnStage.on("click.advance", () => {
            this.loadScene(String(nextId));
          });
        }
      } else {
        const choicesHtml = this.getVisibleChoices(scene)
          .map(
            (choice) =>
              `<button type="button" class="choice-btn" data-next-id="${choice.nextSceneId}">${this.escapeHtml(choice.label)}</button>`,
          )
          .join("");

        this.elements.choicesContainer.html(choicesHtml);

        this.elements.choicesContainer
          .find(".choice-btn")
          .on("click", (event) => {
            event.stopPropagation();
            const nextId = String($(event.currentTarget).data("next-id"));
            this.loadScene(nextId);
          });
      }

      this.renderInventory();
    },

    renderInventory() {
      const itemsHtml = this.state.inventory
        .map((item) => {
          const imgSrc = this.itemImages[item] || `./img/${item}.png`;
          const safeName = this.escapeHtml(item);
          return `
                        <li class="inventory-item" data-name="${safeName}">
                            <img src="${imgSrc}" alt="${safeName}" class="inventory-icon">
                        </li>
                    `;
        })
        .join("");

      this.elements.inventoryList.html(itemsHtml);
    },
    getVisibleChoices(scene) {
      if (!scene.choices) {
        return [];
      }
      return scene.choices.filter((choice) => {
        if (
          choice.minLove !== undefined &&
          this.state.loveMeter < choice.minLove
        ) {
          return false;
        }
        if (
          choice.maxLove !== undefined &&
          this.state.loveMeter > choice.maxLove
        ) {
          return false;
        }
        if (
          choice.requiresItem &&
          !this.state.inventory.includes(choice.requiresItem)
        ) {
          return false;
        }
        return true;
      });
    },
    resolveNextScene(scene) {
      if (!scene.conditionalNext) {
        return scene.nextSceneId;
      }
      const love = this.state.loveMeter;
      for (const rule of scene.conditionalNext) {
        if (rule.minLove !== undefined && love < rule.minLove) continue;
        if (rule.maxLove !== undefined && love > rule.maxLove) continue;
        return rule.to;
      }
      return scene.nextSceneId;
    },

    submitEndingResult(endingTitle) {
      fetch(`${this.mockApiUrl}/stats`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          playerName: this.state.playerName,
          loveMeter: this.state.loveMeter,
          ending: endingTitle,
          createdAt: new Date().toISOString(),
        }),
      }).catch((e) => console.error("ending submit failed", e));
    },

    fetchGlobalStats() {
      this.setLoading(true);
      fetch(`${this.mockApiUrl}/stats`)
        .then((r) => r.json())
        .then((records) => {
          if (!records.length) {
            this.elements.globalStatsContainer.html("<p>No endings yet.</p>");
            return;
          }
          const html = records
            .slice(-10)
            .reverse()
            .map(
              (r) =>
                `<li><strong>${this.escapeHtml(r.playerName)}</strong> - ${r.loveMeter}% (${this.escapeHtml(r.ending)})</li>`,
            )
            .join("");
          this.elements.globalStatsContainer.html(
            `<ul class="stats-list">${html}</ul>`,
          );
        })
        .catch((e) => this.showStatus(`Stats failed: ${e.message}`, "error"))
        .finally(() => this.setLoading(false));
    },

    renderUnlockedEndings() {
      if (!this.state.unlockedEndings.length) {
        this.elements.unlockedEndingsList.html(
          "<li>No endings unlocked yet.</li>",
        );
        return;
      }

      const endingsHtml = this.state.unlockedEndings
        .map((ending) => `<li>${this.escapeHtml(ending)}</li>`)
        .join("");
      this.elements.unlockedEndingsList.html(endingsHtml);
    },

    loadStateFromStorage() {
      const rawSaved = localStorage.getItem(this.storageKey);
      if (!rawSaved) {
        return;
      }

      try {
        const parsed = JSON.parse(rawSaved);
        this.state = { ...this.state, ...parsed };
        if (this.state.playerName) {
          this.elements.playerNameInput.val(this.state.playerName);
          this.elements.continueGameBtn.removeClass("hidden");
        }
      } catch (error) {
        console.error("Error reading localStorage:", error);
        localStorage.removeItem(this.storageKey);
      }
    },

    saveStateToStorage() {
      localStorage.setItem(this.storageKey, JSON.stringify(this.state));
      if (this.state.playerName) {
        this.elements.continueGameBtn.removeClass("hidden");
      }
    },

    resetStorage() {
      localStorage.removeItem(this.storageKey);
      this.state = {
        playerName: "",
        currentSceneId: "1",
        loveMeter: 0,
        timeOfDay: "morning",
        location: "tram 52T",
        inventory: ["wallet", "phone", "keys"],
        unlockedEndings: [],
      };
      this.elements.startForm[0].reset();
      this.elements.continueGameBtn.addClass("hidden");
      this.renderUnlockedEndings();
      this.renderInventory();
      this.switchView("menu-view");
      this.showStatus("Saved data cleared.", "success");
    },

    setLoading(loading) {
      this.isLoading = loading;
      this.elements.loaderOverlay.toggleClass("hidden", !loading);
      this.elements.hintBtn.toggleClass("is-disabled", loading);
      this.elements.choicesContainer
        .find(".choice-btn")
        .prop("disabled", loading);
    },

    showStatus(message, type) {
      if (!message) {
        this.elements.statusMessage.addClass("hidden").text("");
        return;
      }

      this.elements.statusMessage
        .removeClass("hidden error success info")
        .addClass(type)
        .text(message);
    },

    escapeHtml(text) {
      return String(text)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
    },
  };

  App.init();
});
