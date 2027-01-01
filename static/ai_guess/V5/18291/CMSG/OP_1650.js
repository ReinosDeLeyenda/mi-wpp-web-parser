window.WPP_AI_GUESS.register("V5", "18291", "CMSG", "OP_1650", {
  opcode: "OP_1650",
  guessedName: "CMSG_SET_ACTION_BAR_TOGGLES",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["Action Bar", ${bytes[off]}]); off += 1;
    return {
      title: "CMSG_SET_ACTION_BAR_TOGGLES [1650 / 0x0672] (V5 / Build 18291 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
