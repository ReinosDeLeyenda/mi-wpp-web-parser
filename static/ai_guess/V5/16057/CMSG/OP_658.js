window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_658", {
  opcode: "OP_658",
  parse(bytes) (function() {
  window.registerAiGuessParser({
    build: "16057", dir: "CMSG", opcode: "OP_658", hex: "0x0292",
    match: (op, b, d) => String(b) === "16057" && d === "CMSG" && (op === "OP_658" || op === "658" || op === "0x0292"),
    parse: (ctx) => {
      const r = ctx.reader, rows = [["X", r.readFloat().toFixed(4)], ["Y", r.readFloat().toFixed(4)], ["Z", r.readFloat().toFixed(4)], ["Flags / Timestamp (Uint32)", r.readUint32()]];
      if (r.remaining() > 0) rows.push(["Bitpacked Movement / Jump Data (" + r.remaining() + "B)", r.readBytesHex(r.remaining())]);
      return { title: "OP_658 [0x0292 - CMSG Move Jump / Fall] (V5 / Build 16057)", rows };
    }
  });
})();

});
