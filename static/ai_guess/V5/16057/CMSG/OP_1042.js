window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_1042", {
  opcode: "OP_1042",
  parse(bytes) (function() {
  window.registerAiGuessParser({
    build: "16057", dir: "CMSG", opcode: "OP_1042", hex: "0x0412",
    match: (op, b, d) => String(b) === "16057" && d === "CMSG" && (op === "OP_1042" || op === "1042" || op === "0x0412"),
    parse: (ctx) => {
      const r = ctx.reader, rows = [["Flag Byte", r.readUint8()], ["Index / Value (Uint32)", r.readUint32()]];
      return { title: "OP_1042 [0x0412 - CMSG Short Request] (V5 / Build 16057)", rows };
    }
  });
})();

});
