window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_19831", {
  opcode: "OP_19831",
  guessedName: "CMSG_AUTO_EQUIP_ITEM",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["PackSlot", ${bytes[off]}]); off += 1;
    if (off + 1 > bytes.length) return null;
    fields.push(["Slot", ${bytes[off]}]); off += 1;
    return {
      title: "CMSG_AUTO_EQUIP_ITEM [19831 / 0x4D77] (V4 / Build 15211 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
