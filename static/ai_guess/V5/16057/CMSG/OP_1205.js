window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_1205", {
  opcode: "OP_1205",
  parse(bytes) (function() {
  window.registerAiGuessParser({
    build: "16057", dir: "CMSG", opcode: "OP_1205", hex: "0x04B5",
    match: (op, b, d) => String(b) === "16057" && d === "CMSG" && (op === "OP_1205" || op === "1205" || op === "0x04B5"),
    parse: (ctx) => {
      const r = ctx.reader, rows = [];
      rows.push(["Bitpacked Movement Ack (7B)", r.readBytesHex(r.remaining())]);
      return { title: "OP_1205 [0x04B5 - CMSG Move Ack] (V5 / Build 16057)", rows };
    }
  });
})();

});
