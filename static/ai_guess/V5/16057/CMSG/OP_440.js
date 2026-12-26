window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_440", {
  opcode: "OP_440",
  parse(bytes) (function() {
  window.registerAiGuessParser({
    build: "16057", dir: "CMSG", opcode: "OP_440", hex: "0x01B8",
    match: (op, b, d) => String(b) === "16057" && d === "CMSG" && (op === "OP_440" || op === "440" || op === "0x01B8"),
    parse: (ctx) => {
      const r = ctx.reader, rows = [["X", r.readFloat().toFixed(4)], ["Y", r.readFloat().toFixed(4)], ["Z", r.readFloat().toFixed(4)], ["Uint32 / Timestamp", r.readUint32()]];
      if (r.remaining() > 0) rows.push(["Bitpacked Move Data (" + r.remaining() + "B)", r.readBytesHex(r.remaining())]);
      return { title: "OP_440 [0x01B8 - CMSG Movement Update] (V5 / Build 16057)", rows };
    }
  });
})();

});
