window.WPP_AI_GUESS.register("V4", "13329", "SMSG", "OP_1248", {
  opcode: "OP_1248",
  guessedName: "SMSG_BATTLEFIELD_MGR_ENTERING",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["Unk", ${bytes[off]}]); off += 1;
    const fg_10 = readFullGuid(bytes, off); if (!fg_10) return null;
    fields.push(["BG Guid", fg_11.formatted]); off = fg_11.offset;
    return {
      title: "SMSG_BATTLEFIELD_MGR_ENTERING [1248 / 0x04E0] (V4 / Build 13329 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
