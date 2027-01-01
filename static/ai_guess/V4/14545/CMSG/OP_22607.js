window.WPP_AI_GUESS.register("V4", "14545", "CMSG", "OP_22607", {
  opcode: "OP_22607",
  guessedName: "CMSG_SET_ACTION_BAR_TOGGLES",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["Action Bar", ${bytes[off]}]); off += 1;
    return {
      title: "CMSG_SET_ACTION_BAR_TOGGLES [22607 / 0x584F] (V4 / Build 14545 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
