
function renderBoard() {
  const s = Game.state;
  $("#st-hp").text(s.hp);
  $("#st-score").text(s.score);

  const $board = $("#board")
    .css("grid-template-columns", `repeat(${s.cols}, 1fr)`)
    .empty();

  s.cells.forEach((cell, i) => {
    const $tile = $("<button>")
      .attr("type", "button")
      .addClass("tile")
      .toggleClass("open", cell.open)
      .text(cell.flagged ? "F" : cell.open ? "·" : "")
      .on("click", () => {
        Game.openCell(i);
        renderBoard();
      })
      .on("contextmenu", (e) => {
        e.preventDefault();
        Game.toggleFlag(i);
        renderBoard();
      });

    $board.append($tile);
  });
}

$(async function () {
  $("#message").text("Loading monsters…");
  const monsters = await MonsterService.loadMonsters();
  Game.init($("#difficulty").val(), monsters);
  renderBoard();
  $("#message").text(`Loaded ${monsters.length} monsters. Ready.`);
});
