window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_1204", {
  opcode: "OP_1204",
  parse(bytes) (function() {
  window.registerAiGuessParser({
    build: "16057", dir: "CMSG", opcode: "OP_1204", hex: "0x04B4",
    match: (op, b, d) => String(b) === "16057" && d === "CMSG" && (op === "OP_1204" || op === "1204" || op === "0x04B4"),
    parse: (ctx) => {
      const r = ctx.reader, rows = [];
      rows.push(["X", r.readFloat().toFixed(4)], ["Y", r.readFloat().toFixed(4)], ["Z", r.readFloat().toFixed(4)], ["Uint32 / Timestamp", r.readUint32()]);
      if (r.remaining() > 0) rows.push(["Bitpacked Move Data (" + r.remaining() + "B)", r.readBytesHex(r.remaining())]);
      return { title: "OP_1204 [0x04B4 - CMSG Movement Stop/Turn] (V5 / Build 16057)", rows };
    }
  });
})();

});
