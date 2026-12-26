window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2298", {
  opcode: "OP_2298",
  parse(bytes) (function() {
  window.registerAiGuessParser({
    build: "16057", dir: "SMSG", opcode: "OP_2298", hex: "0x08FA",
    match: (op, b, d) => String(b) === "16057" && d === "SMSG" && (op === "OP_2298" || op === "2298" || op === "0x08FA"),
    parse: (ctx) => {
      const r = ctx.reader, rows = [];
      rows.push(["Unit GUID (Uint64)", "0x" + r.readUint64().toString(16).toUpperCase()], ["Unknown Uint64", r.readUint64().toString()], ["Flags / Mask (Uint32)", "0x" + r.readUint32().toString(16).toUpperCase()]);
      if (r.remaining() >= 24) {
        rows.push(["X", r.readFloat().toFixed(4)], ["Y", r.readFloat().toFixed(4)], ["Z", r.readFloat().toFixed(4)], ["Orientation / Radius", r.readFloat().toFixed(4)], ["Param 1 (Float)", r.readFloat().toFixed(4)], ["Param 2 (Float)", r.readFloat().toFixed(4)]);
      }
      if (r.remaining() > 0) rows.push(["Trailing Data", r.readBytesHex(r.remaining())]);
      return { title: "OP_2298 [0x08FA - SMSG Area Trigger / Position] (V5 / Build 16057)", rows };
    }
  });
})();

});
