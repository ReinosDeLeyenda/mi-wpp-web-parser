window.WPP_AI_GUESS.register("V3", "48632", "CMSG", "OP_14863", {
  opcode: "OP_14863",
  guessedName: "CMSG_TIME_SYNC_RESPONSE_3A0F",
  parse(bytes) {
    const { readU32, readF32, readPackedGuid128 } = window.WPP_AI_GUESS.helpers;
    const mover = readPackedGuid128(bytes, 0);
    let off = mover ? mover.offset : 0;
    const seq = bytes.length >= 4 ? readU32(bytes, bytes.length - 4) : 0;
    let posStr = "N/A";
    if (off + 24 <= bytes.length) {
      const x = readF32(bytes, off + 12).toFixed(2);
      const y = readF32(bytes, off + 16).toFixed(2);
      const z = readF32(bytes, off + 20).toFixed(2);
      posStr = `${x}, ${y}, ${z}`;
    }
    return {
      title: "CMSG_TIME_SYNC_RESPONSE_3A0F [14863] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Mover GUID", mover ? mover.formatted : "None"],
        ["Position (X, Y, Z)", posStr],
        ["Sync Sequence / Counter", `${seq}`]
      ]
    };
  }
});
